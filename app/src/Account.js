import { useEffect, useState } from 'react';
import { Alert, ScrollView, View, Text, TextInput, Pressable } from 'react-native';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import * as WebBrowser from 'expo-web-browser';
import { signOut } from 'firebase/auth';
import { auth, db } from './firebase';
import { s } from './styles';

const RS = '\u20B9';
const MINUS = '\u2212';
const MUL = '\u00D7';

const Button = ({ title, ...p }) => <Pressable style={s.button} {...p}><Text style={s.buttonText}>{title}</Text></Pressable>;
const Input = ({ label, ...p }) => (
  <>
    {label ? <Text style={{ fontSize: 14, fontWeight: '600', color: '#1f2937', marginTop: 8, marginBottom: 4 }}>{label}</Text> : null}
    <TextInput style={[s.input, { color: '#000000', backgroundColor: '#ffffff' }]} placeholderTextColor="#777777" {...p} />
  </>
);
const fail = e => Alert.alert('Something went wrong', e.message);

function useMine(name) {
  const [rows, set] = useState(null);
  useEffect(() => onSnapshot(query(collection(db, name), where('userId', '==', auth.currentUser.uid)),
    q => set(q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))), fail), []);
  return rows;
}

export function CartScreen({ cart, setCart, profile, navigation }) {
  const [address, setAddress] = useState(profile.address || '');
  const [busy, setBusy] = useState(false);
  const total = cart.reduce((t, i) => t + i.price * i.qty, 0);
  const setQty = (id, qty) => setCart(c => c.map(i => i.id === id ? { ...i, qty } : i).filter(i => i.qty > 0 || i.id !== id));

  async function place() {
    setBusy(true);
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await auth.currentUser.getIdToken()}` },
        body: JSON.stringify({ address, items: cart.map(({ id, qty }) => ({ id, qty })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCart([]);
      if (data.pay) await WebBrowser.openBrowserAsync(`${process.env.EXPO_PUBLIC_API_URL}/api/pay?id=${data.id}`);
      else Alert.alert('Order confirmed', `Order ${data.id}, total ${RS}${data.total}. DEMO order, no payment taken.`);
      navigation.replace('Orders');
    } catch (e) { fail(e); }
    setBusy(false);
  }
  const confirm = () => {
    if (address.trim().length < 10) return Alert.alert('Enter your full delivery address');
    Alert.alert('Place order?', `Total ${RS}${total}`, [{ text: 'Cancel' }, { text: 'Place order', onPress: place }]);
  };

  if (!cart.length) return <Text style={s.page}>Your cart is empty.</Text>;
  return (
    <ScrollView contentContainerStyle={s.page}>
      {cart.map(i => (
        <View key={i.id}>
          <Text>{i.name} ({RS}{i.price})</Text>
          <View style={s.row}>
            <Text style={s.link} onPress={() => setQty(i.id, i.qty - 1)}>{MINUS}</Text>
            <TextInput style={[s.input, { color: '#000000' }]} keyboardType="number-pad" value={String(i.qty)}
              onChangeText={v => setQty(i.id, Math.max(1, parseInt(v, 10) || 1))} />
            <Text style={s.link} onPress={() => setQty(i.id, i.qty + 1)}>+</Text>
            <Text style={s.link} onPress={() => setQty(i.id, 0)}>Remove</Text>
          </View>
        </View>
      ))}
      <Input label="Delivery address" placeholder="Delivery address" value={address} onChangeText={setAddress} multiline />
      <Text style={s.title}>Total {RS}{total}</Text>
      <Button title={busy ? 'Placing...' : 'Place order'} disabled={busy} onPress={confirm} />
    </ScrollView>
  );
}

export function OrdersScreen() {
  const orders = useMine('orders');
  const [open, setOpen] = useState(null);
  return (
    <ScrollView contentContainerStyle={s.page}>
      {!orders ? <Text>Loading...</Text> : !orders.length && <Text>No orders yet.</Text>}
      {orders?.map(o => (
        <Pressable key={o.id} style={s.input} onPress={() => setOpen(open === o.id ? null : o.id)}>
          <Text style={s.price}>{RS}{o.total}: {o.status}</Text>
          <Text style={s.muted}>Order {o.id}</Text>
          <Text style={s.muted}>Payment: {o.payment}</Text>
          {o.status === 'Awaiting payment' && o.lastPaymentError ? (
            <Text style={s.muted}>Last attempt failed: {o.lastPaymentError}</Text>
          ) : null}
          {o.status === 'Awaiting payment' && <Text style={s.link} onPress={() => WebBrowser.openBrowserAsync(`${process.env.EXPO_PUBLIC_API_URL}/api/pay?id=${o.id}`)}>Pay now (test)</Text>}
          {open === o.id && <>
            {o.items.map(i => <Text key={i.id}>{i.name} {MUL} {i.qty} at {RS}{i.price}</Text>)}
            <Text>{o.address}</Text>
          </>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function ServiceScreen() {
  const list = useMine('serviceRequests');
  const [type, setType] = useState('Installation');
  const [f, setF] = useState({ date: '', address: '', notes: '' });
  async function book() {
    if (!f.date.trim() || f.address.trim().length < 10) return Alert.alert('Enter a date and full address');
    try {
      await addDoc(collection(db, 'serviceRequests'), { ...f, type, userId: auth.currentUser.uid, status: 'Requested', createdAt: serverTimestamp() });
      setF({ date: '', address: '', notes: '' });
      Alert.alert('Service booked');
    } catch (e) { fail(e); }
  }
  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <View style={s.row}>{['Installation', 'Repair', 'Maintenance'].map(t =>
        <Text key={t} style={[s.chip, t === type && s.chipOn]} onPress={() => setType(t)}>{t}</Text>)}</View>
      {[['date', 'Preferred date (DD/MM/YYYY)'], ['address', 'Address'], ['notes', 'Problem or notes']].map(([k, label]) =>
        <Input key={k} label={label} placeholder={label} value={f[k]} onChangeText={v => setF(o => ({ ...o, [k]: v }))} />)}
      <Button title="Book service" onPress={book} />
      <Text style={s.title}>Your bookings</Text>
      {list && !list.length && <Text>No bookings yet.</Text>}
      {list?.map(r => <Text key={r.id} style={s.input}>{r.type} on {r.date}: {r.status}</Text>)}
    </ScrollView>
  );
}

export function ProfileScreen({ profile }) {
  const [f, setF] = useState({ name: profile.name, phone: profile.phone, address: profile.address || '' });
  const labels = { name: 'Name', phone: 'Phone', address: 'Delivery address' };
  const save = () => updateDoc(doc(db, 'users', auth.currentUser.uid), f).then(() => Alert.alert('Profile saved'), fail);
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text>{profile.email} ({profile.role}, {profile.status})</Text>
      {['name', 'phone', 'address'].map(k => <Input key={k} label={labels[k]} placeholder={labels[k]} value={f[k]} onChangeText={v => setF(o => ({ ...o, [k]: v }))} />)}
      <Button title="Save profile" onPress={save} />
      <Text style={s.link} onPress={() => signOut(auth)}>Log out</Text>
    </ScrollView>
  );
}