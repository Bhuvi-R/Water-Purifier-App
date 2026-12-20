import Constants from 'expo-constants';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

// Android remote push does not work inside Expo Go, so it is skipped there
export async function registerPush(uid) {
  if (Constants.executionEnvironment === 'storeClient') return;
  try {
    const N = require('expo-notifications');
    N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
    await N.setNotificationChannelAsync('default', { name: 'Updates', importance: N.AndroidImportance.HIGH });
    if (!(await N.requestPermissionsAsync()).granted) return;
    const { data } = await N.getDevicePushTokenAsync();
    await updateDoc(doc(db, 'users', uid), { fcmToken: data });
  } catch (e) { console.warn('Push setup failed', e.message); }
}
