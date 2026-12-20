import { db, uidOf, notify, FieldValue } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const uid = await uidOf(req);
    const { items, address } = req.body;
    if (!Array.isArray(items) || !items.length || items.length > 60 || new Set(items.map(i => i.id)).size !== items.length
      || items.some(i => !Number.isInteger(i.qty) || i.qty < 1) || typeof address !== 'string' || address.trim().length < 10)
      throw new Error('Invalid order');
    const ref = db.collection('orders').doc();
    let total = 0;
    await db.runTransaction(async t => {
      const user = (await t.get(db.doc(`users/${uid}`))).data();
      const dealer = user.role === 'Dealer';
      if (dealer && user.status !== 'approved') throw new Error('Dealer account is not approved');
      const refs = items.map(i => db.doc(`products/${i.id}`));
      const products = await t.getAll(...refs);
      const prices = dealer ? await t.getAll(...items.map(i => db.doc(`dealerPrices/${i.id}`))) : null;
      total = 0;
      const lines = items.map((i, n) => {
        const p = products[n].data();
        if (!p || p.stock < i.qty) throw new Error(`Not enough stock: ${p?.name || i.id}`);
        const price = prices?.[n].data()?.price ?? p.price;
        total += price * i.qty;
        return { id: i.id, name: p.name, qty: i.qty, price };
      });
      lines.forEach((l, n) => t.update(refs[n], { stock: FieldValue.increment(-l.qty) }));
      t.set(ref, { userId: uid, role: user.role, name: user.name, phone: user.phone, address, items: lines, total,
        status: 'Placed', payment: 'Demo - not paid', createdAt: FieldValue.serverTimestamp() });
    });
    const { RAZORPAY_KEY_ID: key, RAZORPAY_KEY_SECRET: secret } = process.env;
    if (!key) {
      await notify(uid, 'Demo order placed', `Order ${ref.id} for Rs ${total}. No payment taken.`);
      return res.status(200).json({ id: ref.id, total });
    }
    if (!key.startsWith('rzp_test_')) throw new Error('Only Razorpay test keys are allowed');
    await ref.update({ status: 'Awaiting payment', payment: 'Pending' });
    const rz = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${key}:${secret}`).toString('base64') },
      body: JSON.stringify({ amount: total * 100, currency: 'INR', receipt: ref.id }) });
    const data = await rz.json();
    if (!rz.ok) throw new Error(data.error?.description || 'Payment setup failed. Cancel this order in Admin.');
    await ref.update({ razorpayOrderId: data.id });
    res.status(200).json({ id: ref.id, total, pay: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
}
