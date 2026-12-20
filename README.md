# Water Purifier Shop 

## 1. Install
Node.js LTS (nodejs.org), VS Code, and Expo Go on your Android phone. Unzip and open the folder in VS Code.

## 2. Firebase (Spark plan)
1. console.firebase.google.com > Add project.
2. Authentication > Sign-in method > enable Email/Password.
3. Firestore Database > Create database (production mode).
4. Firestore > Rules: paste backend/firestore.rules > Publish.
5. Project settings > add a Web app. Keep the config values.

## 3. Add products
Project settings > Service accounts > Generate new private key.
Save it as backend/serviceAccountKey.json. NEVER share or upload this file.
    cd backend
    npm install
    npm run seed

## 4. Run the app (from the main folder)
    npx create-expo-app@latest app --template blank
Copy everything inside water-purifier-mobile (App.js, src, assets, .env.example) into app, replacing App.js.
    cd app
    npx expo install firebase @react-native-async-storage/async-storage @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context expo-web-browser expo-notifications expo-constants
Copy .env.example to .env, fill in the Web app values, then:
    npx expo start
Scan the QR code with Expo Go. If Expo Go reports an SDK version mismatch, follow the message it shows.

## Make an Admin
Register in the app, then in Firestore edit your users document: role = Admin, status = approved.


## 5. Admin panel (Windows, VS Code terminal)
    cd water-purifier-admin
    copy .env.example .env
    npm install
    npm run dev
Fill .env with the same Firebase Web app values. Log in with your Admin account.

## 6. Cloudinary (product photos)
Create a free account, then Settings > Upload > add an UNSIGNED upload preset (limit it to images).
Put your cloud name and preset name in .env. In Products > Edit, upload a photo that matches the product, then Save.

## 7. Deploy on Vercel (needed before the app can place orders)
    cd water-purifier-admin
    npx vercel
In Vercel > Project > Settings > Environment Variables add all the VITE_ values and FIREBASE_SERVICE_ACCOUNT
(the service account JSON on one line). This gets the one-line version on your clipboard:
    node -e "console.log(JSON.stringify(require('../backend/serviceAccountKey.json')))" | clip
Then run: npx vercel --prod
Put the live address in the app's .env as EXPO_PUBLIC_API_URL and restart with: npx expo start -c
Add your Vercel domain in Firebase > Authentication > Settings > Authorized domains.

## 8. Keys and accounts (server keys go in Vercel > Environment Variables, then redeploy)
- Razorpay: dashboard in Test Mode > API Keys. RAZORPAY_KEY_ID (rzp_test_...), RAZORPAY_KEY_SECRET. Without them orders are labelled Demo.
- EmailJS: add an email service and a template with To = {{to_email}}, using {{title}} and {{message}}.
  Account > Security: allow API requests from non-browser apps. Set the four EMAILJS_ values.
- TextBee: install its Android app on a phone with a SIM, link it, create TEXTBEE_API_KEY.
  Free plan: 50 a day, 300 a month. Carrier SMS charges may apply. Numbers are sent as +91.
- Local admin status changes: set VITE_API_URL to your Vercel address, restart npm run dev.

## 9. Product images
All 55 images and 3 banners are included (drawn illustrations, not photographs).
You do not need to upload anything. A Cloudinary upload in Admin replaces the built-in image.

## 10. Push notifications (needs a development build, not Expo Go)
1. Firebase > Project settings > add an Android app, package com.example.waterpurifier.
2. Download google-services.json into the app folder.
3. In app/app.json under "expo" > "android" add:
   "package": "com.example.waterpurifier", "googleServicesFile": "./google-services.json"
4. Install Android Studio (with an emulator or USB debugging), then in the app folder:
    npx expo run:android

## Note
Stock is reserved when checkout starts. If a payment is abandoned, the buyer can use Pay now in Orders,
or the Admin can cancel it and correct the stock.
