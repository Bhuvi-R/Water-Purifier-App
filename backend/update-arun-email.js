
const admin = require('firebase-admin');

admin.initializeApp({
  credential: admin.credential.cert(
    require('./serviceAccountKey.json.json')
  )
});

const auth = admin.auth();
const db = admin.firestore();

async function updateEmail() {
  const uid = 'mtrfeu0kGlaRc4PB7SzuwaAzT392';
  const newEmail = 'ksarun459@gmail.com';

  // Update Firebase Authentication
  await auth.updateUser(uid, {
    email: newEmail
  });

  // Update Firestore user document
  await db.collection('users').doc(uid).update({
    email: newEmail
  });

  console.log('Arun email updated successfully!');
  console.log('New email:', newEmail);
}

updateEmail().catch(error => {
  console.error('Email update failed:', error.message);
  process.exitCode = 1;
});
