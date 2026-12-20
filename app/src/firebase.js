
import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  initializeAuth,
  getReactNativePersistence
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyDr878VPbpi0ILBjXF3wDnsUUTt2URoSvw",
  authDomain: "water-purifier-shop.firebaseapp.com",
  projectId: "water-purifier-shop",
  appId: "1:887246581140:web:50940a2a34af182bc67381"
};

const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);
