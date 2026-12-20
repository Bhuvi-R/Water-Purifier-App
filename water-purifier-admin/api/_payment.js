import crypto from 'node:crypto';
import { db, notify, FieldValue } from './_lib.js';

export const PAID = 'Paid (Razorpay test)';

export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Marks an order paid exactly once, no matter how many times it is called.
// Returns 'paid' (just updated), 'already' (was already paid) or 'review' (order was not awaiting payment).
export async function markPaid(orderId, paymentId, source) {
  const ref = db.doc(`orders/${orderId}`);
  let result = 'already';
  let order = null;

  await db.runTransaction(async t => {
    result = 'already';
    order = null;
    const o = (await t.get(ref)).data();
    if (!o) throw new Error('Order not found');

    if (o.razorpayPaymentId || o.payment === PAID) return;

    if (o.status === 'Awaiting payment') {
      t.update(ref, {
        status: 'Placed',
        payment: PAID,
        razorpayPaymentId: paymentId,
        paymentConfirmedBy: source,
        paidAt: FieldValue.serverTimestamp()
      });
      result = 'paid';
      order = o;
    } else {
      // Money arrived but the order was not waiting for payment (for example cancelled by admin).
      t.update(ref, {
        latePaymentId: paymentId,
        paymentNote: `Payment ${paymentId} received while order was "${o.status}". Review or refund in Razorpay.`
      });
      result = 'review';
    }
  });

  if (result === 'paid') {
    try {
      await notify(order.userId, 'Order confirmed', `Order ${orderId} for Rs ${order.total} is paid.`);
    } catch (e) {
      console.error('notify failed:', e.message);
    }
  }
  return result;
}

// Records a failed attempt. The order stays "Awaiting payment" so the customer can retry.
export async function recordFailure(orderId, paymentId, code, description) {
  const ref = db.doc(`orders/${orderId}`);
  await db.runTransaction(async t => {
    const o = (await t.get(ref)).data();
    if (!o || o.status !== 'Awaiting payment' || o.razorpayPaymentId) return;
    if (o.lastFailedPaymentId === paymentId) return; // duplicate webhook delivery
    t.update(ref, {
      payment: 'Pending',
      lastFailedPaymentId: paymentId || null,
      lastPaymentError: [code, description].filter(Boolean).join(': ') || 'Payment failed',
      paymentAttempts: FieldValue.increment(1)
    });
  });
}

// Asks Razorpay directly whether this order has a captured payment. Safe: it only trusts Razorpay's reply.
export async function syncFromRazorpay(orderId, o) {
  try {
    const { RAZORPAY_KEY_ID: key, RAZORPAY_KEY_SECRET: secret } = process.env;
    if (!key || !secret || !key.startsWith('rzp_test_') || !o?.razorpayOrderId) return 'none';

    const r = await fetch(`https://api.razorpay.com/v1/orders/${o.razorpayOrderId}/payments`, {
      headers: { Authorization: 'Basic ' + Buffer.from(`${key}:${secret}`).toString('base64') }
    });
    if (!r.ok) throw new Error(`Razorpay responded ${r.status}`);

    const data = await r.json();
    const good = (data.items || []).find(p =>
      p.status === 'captured' &&
      p.order_id === o.razorpayOrderId &&
      p.currency === 'INR' &&
      p.amount === Math.round(Number(o.total) * 100));
    if (!good) return 'none';

    return await markPaid(orderId, good.id, 'status-check');
  } catch (e) {
    console.error('syncFromRazorpay failed:', e.message);
    return 'none';
  }
}