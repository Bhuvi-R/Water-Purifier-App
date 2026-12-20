import { db, uidOf, notify } from './_lib.js';
const allowed = {
  orders: ['Awaiting payment', 'Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'],
  users: ['pending', 'approved', 'rejected'],
  serviceRequests: ['Requested', 'Assigned', 'Completed', 'Cancelled'],
};
export default async function handler(req, res) {
  try {
    const admin = (await db.doc(`users/${await uidOf(req)}`).get()).data();
    if (admin?.role !== 'Admin') return res.status(403).json({ error: 'Admin only' });
    const { path, id, status } = req.body;
    if (!allowed[path]?.includes(status) || !/^\w+$/.test(id)) throw new Error('Invalid status');
    const ref = db.doc(`${path}/${id}`);
    await ref.update({ status });
    const d = (await ref.get()).data();
    const label = { orders: 'Order', users: 'Dealer account', serviceRequests: 'Service request' }[path];
    await notify(path === 'users' ? id : d.userId, `${label} update`, `Status is now ${status}.`);
    res.status(200).json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
}
