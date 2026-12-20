import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
export { FieldValue };
const env = process.env;
if (!getApps().length) initializeApp({ credential: cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)) });
export const db = getFirestore();
export const uidOf = async req => (await getAuth().verifyIdToken((req.headers.authorization || '').replace('Bearer ', ''))).uid;

const post = async (url, body, headers = {}) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${url} ${r.status} ${await r.text()}`);
};
// A failed message never breaks an order; errors appear in Vercel logs
export async function notify(uid, title, message) {
  const u = (await db.doc(`users/${uid}`).get()).data();
  if (!u) return;
  const jobs = [db.collection('notifications').add({ userId: uid, title, message, createdAt: FieldValue.serverTimestamp() })];
  if (u.fcmToken) jobs.push(getMessaging().send({ token: u.fcmToken, notification: { title, body: message },
    android: { notification: { channelId: 'default' } } }));
  if (env.EMAILJS_SERVICE_ID) jobs.push(post('https://api.emailjs.com/api/v1.0/email/send', {
    service_id: env.EMAILJS_SERVICE_ID, template_id: env.EMAILJS_TEMPLATE_ID, user_id: env.EMAILJS_PUBLIC_KEY,
    accessToken: env.EMAILJS_PRIVATE_KEY, template_params: { to_email: u.email, title, message } }));
  if (env.TEXTBEE_API_KEY) jobs.push(post('https://api.textbee.dev/api/v1/gateway/send-sms',
    { recipients: [`+91${u.phone}`], message: `${title}: ${message}` }, { 'x-api-key': env.TEXTBEE_API_KEY }));
  (await Promise.allSettled(jobs)).forEach(r => r.reason && console.error(r.reason.message));
}
