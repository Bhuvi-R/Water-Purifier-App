import { useEffect, useState } from 'react';
import { View, Text, TextInput, FlatList, Image, Pressable, ScrollView, Alert } from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from './firebase';
import { s } from './styles';
import { productImages, banners } from './images';

const categories = ['All', 'Water Purifiers', 'Water Dispensers', 'Water Pumps', 'Filters', 'Spare Parts'];

const Photo = ({ product, style }) =>
  <Image source={product.imageUrl ? { uri: product.imageUrl } : productImages[product.id]} style={style} resizeMode="contain" />;

export function CatalogScreen({ navigation, profile }) {
  const [products, setProducts] = useState(null);
  const [dealer, setDealer] = useState({});
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const approved = profile.role === 'Dealer' && profile.status === 'approved';
  const fail = e => Alert.alert('Could not load', e.message);

  useEffect(() => onSnapshot(collection(db, 'products'),
    q => setProducts(q.docs.map(d => ({ id: d.id, ...d.data() }))), fail), []);
  useEffect(() => {
    if (!approved) { setDealer({}); return; }
    return onSnapshot(collection(db, 'dealerPrices'),
      q => setDealer(Object.fromEntries(q.docs.map(d => [d.id, d.data().price]))), fail);
  }, [approved]);

  const shown = (products || [])
    .filter(p => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(search.toLowerCase()))
    .map(p => ({ ...p, price: dealer[p.id] ?? p.price }));

  return (
    <View style={s.screen}>
      {profile.role === 'Dealer' && !approved && <Text style={s.banner}>Dealer account {profile.status}. Wholesale prices appear after Admin approval.</Text>}
      <View style={s.row}>{['Cart', 'Orders', 'Service', 'Profile'].map(n =>
        <Text key={n} style={s.link} onPress={() => navigation.navigate(n)}>{n}</Text>)}</View>
      <TextInput style={s.input} placeholder="Search products" value={search} onChangeText={setSearch} />
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
        {['Water Purifiers', 'Filters', 'Water Pumps'].map((cat, i) =>
          <Pressable key={cat} onPress={() => setCategory(cat)}>
            <Image source={banners[i]} style={s.promo} />
          </Pressable>)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
        {categories.map(c => <Text key={c} onPress={() => setCategory(c)} style={[s.chip, c === category && s.chipOn]}>{c}</Text>)}
      </ScrollView>
      <FlatList data={shown} numColumns={2} keyExtractor={p => p.id}
        ListEmptyComponent={<Text style={s.muted}>{products ? 'No products found.' : 'Loading products…'}</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.card} onPress={() => navigation.navigate('Details', { product: item })}>
            <Photo product={item} style={s.thumb} />
            <Text numberOfLines={2}>{item.name}</Text>
            <Text style={s.price}>₹{item.price}</Text>
          </Pressable>
        )} />
      <Text style={s.link} onPress={() => signOut(auth)}>Log out</Text>
    </View>
  );
}

export function DetailsScreen({ route, add }) {
  const p = route.params.product;
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Photo product={p} style={s.hero} />
      <Text style={s.title}>{p.name}</Text>
      <Text style={s.price}>₹{p.price}</Text>
      <Text style={s.muted}>{p.category}. {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</Text>
      <Text>{p.description}</Text>
      <Pressable style={s.button} disabled={p.stock < 1} onPress={() => { add(p); Alert.alert('Added to cart', p.name); }}>
        <Text style={s.buttonText}>Add to cart</Text>
      </Pressable>
    </ScrollView>
  );
}
