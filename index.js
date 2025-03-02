/**
 * @format
 */

// Polyfill for queueMicrotask in case it's not available (e.g., on Hermes)
if (typeof queueMicrotask !== 'function') {
  global.queueMicrotask = (cb) => Promise.resolve().then(cb);
}

import { AppRegistry } from 'react-native';
import App, { navigate } from './App';
import { name as appName } from './app.json';
import PushNotification, { Importance } from 'react-native-push-notification';
import { NavigationContainer } from '@react-navigation/native';
import messaging from '@react-native-firebase/messaging';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Configure push notifications
PushNotification.configure({
  onNotification: async function (notification) {
    console.log("Notification received: ", notification);

    // Destructure properties from notification.data (with fallback)
    const { title, message, image } = notification.data || {};

    // When the user clicks on the notification
    if (notification.userInteraction) {
      const fetchRequest = async () => {
        try {
          const userId = await AsyncStorage.getItem('userId');
          const { data } = await axios.get(
            `https://vaidikworldastrology.com/api/astrologer.php?method=lastRequest&astrologerId=${userId}`
          );
          console.log(data, "getRequest");
          const remoteMessage = data?.response;
          if (remoteMessage?.room) {
            // Navigate to AcceptPop with the remote message data
            navigate('AcceptPop', {
              docid: remoteMessage?.DocId,
              userId: remoteMessage?.userId,
              roomId: remoteMessage?.room,
              token: remoteMessage?.userToken,
              type: remoteMessage?.type,
            });
          }
        } catch (error) {
          console.log('getRequest Error:', error);
        }
      };
      await fetchRequest();
      return; // Stop further processing since notification was clicked
    }

    // Trigger a local notification when the app is in foreground
    PushNotification.localNotification({
      channelId: "Heytap_PUSHxxx",
      title: title || "News Update",
      message: message || "Check New Headlines",
      bigPictureUrl: image, // For showing an image in the notification
      soundName: "sound",    // Optional custom sound name
      largeIcon: image,      // Optional large icon image
    });
  },
});

// Create notification channel (Android)
PushNotification.createChannel(
  {
    channelId: "Heytap_PUSHxxx",        // (required)
    channelName: "Your_khabri_updatexxx", // (required)
    soundName: "sound",                 // Optional custom sound
    importance: Importance.HIGH,        // Notification importance
    vibrate: true,                      // Enables vibration
  },
  (created) => console.log(`createChannel returned '${created}'`)
);

// Register the main App component
AppRegistry.registerComponent(appName, () => App);
