import crypto from 'node:crypto';
import { db } from './_lib.js';
import { markPaid, syncFromRazorpay, safeEqual, PAID } from './_payment.js';

// While you use rzp_test_ keys, hide UPI. UPI Intent cannot work in test mode.
// Cards and Netbanking give a mock page with Success / Failure buttons.
// Set to false later if you want to see whether a UPI ID box is offered.
const HIDE_UPI_IN_TEST = true;

export default async function handler(req, res) {
  try {
    const id = String(req.query.id || '');
    if (!/^\w+$/.test(id)) throw new Error('Bad order');

    const ref = db.doc(`orders/${id}`);
    const o = (await ref.get()).data();
    if (!o?.razorpayOrderId) throw new Error('Order not found');

    if (req.method === 'POST') {
      const { razorpay_payment_id: pid, razorpay_signature: sig = '', razorpay_order_id: oid } = req.body || {};
      if (!pid || !sig || !process.env.RAZORPAY_KEY_SECRET) {
        throw new Error('Payment verification details missing');
      }
      if (oid && oid !== o.razorpayOrderId) throw new Error('Payment verification failed');

      const good = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${o.razorpayOrderId}|${pid}`)
        .digest('hex');
      if (!safeEqual(good, sig)) throw new Error('Payment verification failed');

      await markPaid(id, pid, 'callback');
      return res.status(200).json({ ok: true });
    }

    if (req.method !== 'GET') return res.status(405).send('Method not allowed');

    const alreadyPaid = o.payment === PAID || o.razorpayPaymentId;
    if (o.status === 'Awaiting payment' && !alreadyPaid) {
      // Self-heal: if Razorpay already captured a payment for this order, record it now.
      const r = await syncFromRazorpay(id, o);
      if (r === 'paid' || r === 'already') {
        return res.send('Payment already received. Your order is confirmed. You can close this page and return to the app.');
      }
    } else if (alreadyPaid) {
      return res.send('Payment already received. Your order is confirmed. You can close this page and return to the app.');
    } else {
      return res.send('This order does not need payment.');
    }

    const key = process.env.RAZORPAY_KEY_ID;
    if (!key || !key.startsWith('rzp_test_')) throw new Error('Razorpay test key is missing or invalid');

    const options = {
      key,
      amount: Math.round(Number(o.total) * 100),
      currency: 'INR',
      order_id: o.razorpayOrderId,
      name: 'Water Purifier Shop',
      description: 'Water Purifier Test Payment'
    };
    if (HIDE_UPI_IN_TEST) options.config = { display: { hide: [{ method: 'upi' }] } };

    const optionsJson = JSON.stringify(options).replace(/</g, '\\u003c');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Water Purifier Payment</title>
</head>
<body>
<h2 id="m">Test payment: Rs ${Number(o.total)}</h2>
<p>Test Mode</p>
<button id="b">Pay now</button>

<script
src="https://checkout.razorpay.com/v1/checkout.js"
onerror="document.getElementById('m').textContent='Unable to load Razorpay. Check internet connection.'">
</script>

<script>
const options = ${optionsJson};

options.handler = async function (r) {
  document.getElementById('m').textContent = 'Verifying payment...';
  try {
    const x = await fetch(location.href, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(r)
    });
    if (!x.ok) {
      const data = await x.json().catch(function () { return {}; });
      throw new Error(data.error || 'Payment verification failed');
    }
    document.getElementById('m').textContent =
      'Payment successful. Close this page to return to the app.';
    document.getElementById('b').hidden = true;
  } catch (e) {
    document.getElementById('m').textContent =
      e.message + ' If money was taken, your order will update automatically in a minute.';
  }
};

options.modal = {
  ondismiss: function () {
    document.getElementById('m').textContent = 'Payment cancelled. You can try again.';
  }
};

document.getElementById('b').onclick = function () {
  try {
    if (typeof Razorpay === 'undefined') {
      throw new Error('Razorpay Checkout could not load. Check internet connection.');
    }
    const payment = new Razorpay(options);
    payment.on('payment.failed', function (response) {
      document.getElementById('m').textContent =
        (response.error && response.error.description) || 'Razorpay payment failed';
    });
    payment.open();
  } catch (e) {
    document.getElementById('m').textContent = e.message;
  }
};
</script>
</body>
</html>`);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
}