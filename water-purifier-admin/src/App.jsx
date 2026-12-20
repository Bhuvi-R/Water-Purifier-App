import React, { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, getDoc, onSnapshot, writeBatch } from 'firebase/firestore';

const env = import.meta.env;
const app = initializeApp({ apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID });
const auth = getAuth(app), db = getFirestore(app);
const fail = e => alert(e.message);

function useAll(name) {
  const [rows, set] = useState([]);
  useEffect(() => onSnapshot(collection(db, name), q => set(q.docs.map(d => ({ ...d.data(), id: d.id }))), fail), [name]);
  return rows;
}
async function setStatus(path, id, status) {
  const res = await fetch('/api/status', { method: 'POST', body: JSON.stringify({ path, id, status }),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await auth.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error('Update failed. Check the Vercel deployment and logs.');
}
const Status = ({ path, id, value, options }) => (
  <select value={value} onChange={e => confirm(`Change status to ${e.target.value}?`) &&
    setStatus(path, id, e.target.value).catch(fail)}>
    {options.map(o => <option key={o}>{o}</option>)}
  </select>
);
const Table = ({ head, rows }) => rows.length ? (
  <div className="scroll"><table>
    <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map(([key, ...cells]) => <tr key={key}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
  </table></div>
) : <p>Nothing here yet.</p>;

function Products() {
  const products = useAll('products'), prices = useAll('dealerPrices');
  const [f, setF] = useState(null);
  const edit = p => setF(p ? { ...p, dealerPrice: prices.find(d => d.id === p.id)?.price ?? '' }
    : { id: doc(collection(db, 'products')).id, name: '', category: 'Filters', description: '', price: '', dealerPrice: '', stock: 0, imageUrl: '' });
  async function upload(file) {
    const body = new FormData();
    body.append('file', file); body.append('upload_preset', env.VITE_CLOUDINARY_PRESET);
    const data = await (await fetch(`https://api.cloudinary.com/v1_1/${env.VITE_CLOUDINARY_CLOUD}/image/upload`, { method: 'POST', body })).json();
    if (!data.secure_url) return alert(data.error?.message || 'Upload failed. Check Cloudinary settings.');
    setF(o => ({ ...o, imageUrl: data.secure_url }));
  }
  async function save(e) {
    e.preventDefault();
    const { id, dealerPrice, ...p } = f;
    if (+dealerPrice >= +p.price) return alert('Dealer price must be lower than customer price');
    const b = writeBatch(db);
    b.set(doc(db, 'products', id), { ...p, price: +p.price, stock: +p.stock });
    b.set(doc(db, 'dealerPrices', id), { price: +dealerPrice });
    await b.commit().then(() => setF(null), fail);
  }
  const remove = id => {
    if (!confirm('Delete this product?')) return;
    const b = writeBatch(db);
    b.delete(doc(db, 'products', id)); b.delete(doc(db, 'dealerPrices', id));
    b.commit().catch(fail);
  };
  return (<>
    <button onClick={() => edit()}>Add product</button>
    {f && <form onSubmit={save}>
      {['name', 'category', 'description', 'price', 'dealerPrice', 'stock'].map(k => <label key={k}>{k}
        <input required value={f[k]} type={['price', 'dealerPrice', 'stock'].includes(k) ? 'number' : 'text'} min="0"
          onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
      <label>Photo<input type="file" accept="image/*" onChange={e => e.target.files[0] && upload(e.target.files[0])} /></label>
      <img src={f.imageUrl || `/products/${f.id}.jpg`} alt={f.name} />
      <button>Save product</button><button type="button" onClick={() => setF(null)}>Cancel</button>
    </form>}
    <Table head={['Name', 'Price', 'Dealer', 'Stock', 'Photo', '']} rows={products.map(p => [p.id, p.name, p.price,
      prices.find(d => d.id === p.id)?.price, p.stock, <img className="thumb" src={p.imageUrl || `/products/${p.id}.jpg`} alt={p.name} />,
      <><button onClick={() => edit(p)}>Edit</button><button onClick={() => remove(p.id)}>Delete</button></>])} />
  </>);
}

function Dashboard() {
  const [tab, setTab] = useState('Orders');
  const orders = useAll('orders'), users = useAll('users'), services = useAll('serviceRequests');
  const dealers = users.filter(u => u.role === 'Dealer'), customers = users.filter(u => u.role === 'Customer');
  const who = id => { const u = users.find(x => x.id === id); return u ? `${u.name} (${u.phone})` : id; };
  return (<main>
    <header><h1>Water Purifier Admin</h1><button onClick={() => signOut(auth)}>Log out</button></header>
    <section>{[['Orders', orders.length], ['Customers', customers.length], ['Dealers', dealers.length],
      ['Pending dealers', dealers.filter(d => d.status === 'pending').length], ['Service requests', services.length]]
      .map(([l, n]) => <div key={l}><b>{n}</b>{l}</div>)}</section>
    <nav>{['Orders', 'Dealers', 'Customers', 'Service desk', 'Products'].map(t =>
      <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</nav>
    {tab === 'Orders' && <Table head={['Order', 'Buyer', 'Items', 'Total', 'Status']} rows={orders.map(o => [o.id, o.id,
      <>{o.name} ({o.role}), {o.phone}<br />{o.address}</>,
      <details><summary>{o.items.length} items</summary>{o.items.map(i => <p key={i.id}>{i.name} × {i.qty} at ₹{i.price}</p>)}{o.payment}</details>,
      `₹${o.total}`, <Status path="orders" id={o.id} value={o.status} options={['Awaiting payment', 'Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']} />])} />}
    {tab === 'Dealers' && <Table head={['Name', 'Email', 'Phone', 'Approval']} rows={dealers.map(d => [d.id, d.name, d.email, d.phone,
      <Status path="users" id={d.id} value={d.status} options={['pending', 'approved', 'rejected']} />])} />}
    {tab === 'Customers' && <Table head={['Name', 'Email', 'Phone', 'Address']} rows={customers.map(c => [c.id, c.name, c.email, c.phone, c.address])} />}
    {tab === 'Service desk' && <Table head={['Customer', 'Type', 'Date', 'Address and notes', 'Status']} rows={services.map(r => [r.id, who(r.userId), r.type, r.date,
      `${r.address}. ${r.notes}`, <Status path="serviceRequests" id={r.id} value={r.status} options={['Requested', 'Assigned', 'Completed', 'Cancelled']} />])} />}
    {tab === 'Products' && <Products />}
  </main>);
}

export default function App() {
  const [state, setState] = useState('loading');
  useEffect(() => onAuthStateChanged(auth, async u => {
    if (!u) return setState('out');
    try {
      if ((await getDoc(doc(db, 'users', u.uid))).data()?.role === 'Admin') return setState('admin');
      alert('This account is not an Admin.');
    } catch (e) { fail(e); }
    signOut(auth);
  }), []);
  if (state === 'loading') return <p>Loading…</p>;
  if (state === 'admin') return <Dashboard />;
  const login = e => {
    e.preventDefault();
    const { email, password } = e.target.elements;
    signInWithEmailAndPassword(auth, email.value, password.value).catch(fail);
  };
  return <form className="login" onSubmit={login}><h1>Admin login</h1>
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password" required />
    <button>Log in</button></form>;
}
