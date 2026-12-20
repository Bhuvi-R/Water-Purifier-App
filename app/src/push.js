import Constants from 'expo-constants';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

export async function registerPush(uid) {
  try {
    const N = require('expo-notifications');

    N.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false
      })
    });

    await N.setNotificationChannelAsync('default', {
      name: 'Updates',
      importance: N.AndroidImportance.HIGH
    });

    const permission = await N.requestPermissionsAsync();

    if (!permission.granted) {
      console.log('Notification permission not granted');
      return;
    }

    const { data } = await N.getDevicePushTokenAsync();

    if (data) {
      await updateDoc(doc(db, 'users', uid), {
        fcmToken: data
      });
      console.log('FCM token saved successfully');
    }
  } catch (error) {
    console.warn('Push setup failed:', error);
  }
}