import crypto from 'node:crypto';
import { db } from './_lib.js';
import { markPaid, recordFailure, safeEqual } from './_payment.js';

// Razorpay signs the exact raw bytes, so we must not let Vercel parse the body first.
export const config = { api: { bodyParser: false } };

const readRaw = req => new Promise((resolve, reject) => {
  if (Buffer.isBuffer(req.body)) return resolve(req.body);
  if (typeof req.body === 'string') return resolve(Buffer.from(req.body));
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => resolve(Buffer.concat(chunks)));
  req.on('error', reject);
});

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error('RAZORPAY_WEBHOOK_SECRET is not set');
    return res.status(500).json({ error: 'Webhook not configured' });
  }

  try {
    const raw = await readRaw(req);
    const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
    const received = String(req.headers['x-razorpay-signature'] || '');
    if (!received || !safeEqual(expected, received)) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const body = JSON.parse(raw.toString('utf8'));
    const event = body.event;
    const payment = body.payload?.payment?.entity;
    const rzpOrderId = payment?.order_id || body.payload?.order?.entity?.id;

    if (!['payment.captured', 'order.paid', 'payment.failed'].includes(event) || !payment || !rzpOrderId) {
      return res.status(200).json({ ignored: true });
    }

    const snap = await db.collection('orders').where('razorpayOrderId', '==', rzpOrderId).limit(1).get();
    if (snap.empty) return res.status(200).json({ ignored: 'unknown order' });

    const doc = snap.docs[0];
    const o = doc.data();

    if (event === 'payment.failed') {
      await recordFailure(doc.id, payment.id, payment.error_code, payment.error_description);
      return res.status(200).json({ ok: true, event });
    }

    // Success events: trust only if amount and currency match our own order record.
    if (payment.status !== 'captured' ||
        payment.currency !== 'INR' ||
        payment.amount !== Math.round(Number(o.total) * 100)) {
      console.error('Webhook amount/status mismatch for order', doc.id);
      return res.status(200).json({ ignored: 'mismatch' });
    }

    const result = await markPaid(doc.id, payment.id, 'webhook');
    return res.status(200).json({ ok: true, result });
  } catch (e) {
    console.error('webhook error:', e.message);
    return res.status(500).json({ error: 'Webhook processing failed' }); // Razorpay will retry
  }
}