import React, { useEffect } from 'react';
import { StyleSheet, Text, View, PermissionsAndroid, InteractionManager, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Home from './src/Home';
import Splash from './src/MainScreen/Splash';
import Login from './src/MainScreen/Login';
import messaging from '@react-native-firebase/messaging';
import Onboarding from './src/MainScreen/Onboarding';
import Support from './src/Support';
import CallHistory from './src/call/CallHistory';
import ChatHistory from './src/Chat/ChatHistory';
import Waitlist from './src/Waitlist/Waitlist';
import Earning from './src/Earning/Earning';
import Wallet from './src/Wallet/Wallet';
import Offers from './src/Offers/Offers';
import Report from './src/Report/Report';
import Followers from './src/Followers/Followers';
import Review from './src/Rating/Review';
import Profile from './src/Profile/Profile';
import Trianing from './src/Training/Training';
import Rules from './src/Rules';
import ChatScreen from './src/Chat/ChatScreen';
import VideoCall from './src/Videocall/VideoCall';
import Colors from './src/Utitlies/Colors';
import Family from './src/Utitlies/Family';
import { UserAuthContextProvider } from './src/Context/UserAuthContext';
// import OneSignal from 'react-native-onesignal';
import Accept from './src/Accept';
import EditProfile from './src/Profile/EditProfile';
import ViewKundli from './src/ViewKundli';
import VoiceCall from './src/VoiceCall';
import CallAccept from './src/CallAccept';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Acceptpop from './src/Acceptpop';
import CallCoket from './src/Callcoket';
import VideoSocket from './src/Sockerio';
import { app } from './firebase.config';
import { http } from './src/utils/AxiosInstance';
export const navigationRef = React.createRef();

export function navigate(name, params) {
  navigationRef.current?.navigate(name, params);
}

const App = () => {


  async function requestUserPermission() {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (enabled) {
      console.log('Authorization status:', authStatus);
    }
  }

  const fetchRequest = async () => {
    try {
      // Alert.alert('Notification recived')
      const userId = await AsyncStorage.getItem('userId');
      const { data } = await http.get(`/`,{params:{
        method:"lastRequest",astrologerId:userId
      }})
      console.log(data, "getRequest");
      const remoteMessage= data?.response
      if(remoteMessage?.room){
        navigate('AcceptPop',{docid:remoteMessage?.DocId,userId:remoteMessage?.userId,roomId:remoteMessage?.room,token:remoteMessage?.userToken,type:remoteMessage?.type})

      }
    } catch (error) {
      console.log('getRequest Error:', error);
    }
  };

  useEffect(() => {
    fetchRequest();
  }, []);

  useEffect(() => {
    messaging().onMessage(async remoteMessage => {
      console.log('A new FCM message arrived!', remoteMessage);
      fetchRequest();
    });

    messaging().onNotificationOpenedApp(remoteMessage => {
      fetchRequest();
      console.log('Notification caused app to open from background state', remoteMessage);
    });

    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log(remoteMessage, "remoteMessage");
      fetchRequest();
    });

    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          fetchRequest();
        }
      });

    const fetchToken = async () => {
      const oldToken = await AsyncStorage.getItem('token');
      if (!oldToken) {
        const fcmToken = await messaging().getToken();
        if (fcmToken) {
          try {
            console.log('New Token:', fcmToken);
            await AsyncStorage.setItem('token', fcmToken);
          } catch (error) {
            console.error('Error saving token:', error);
          }
        }
      } else {
        console.log('Old Token:', oldToken);
      }
    };

    requestUserPermission();
    fetchToken();
  }, []);



  const Stack = createNativeStackNavigator();

  const requestPermissions = async () => {
    const granted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.CAMERA
    );

    if (!granted) {
      await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        PermissionsAndroid.PERMISSIONS.CAMERA,
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      ]);
    }
  };

  useEffect(() => {
    requestPermissions();
  }, []);

  return (
    <UserAuthContextProvider>
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerTitleStyle: {
              fontSize: 16,
              fontFamily: Family.Medium,
              color: Colors.dark,
            },
            headerTintColor: Colors.primary,
          }}>
          <Stack.Screen
            name="Home"
            component={Home}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="VoiceCall"
            component={VoiceCall}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="CallAccept"
            component={CallAccept}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Splash"
            component={Splash}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="CallScreen"
            component={CallCoket}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="VideoScreen"
            component={VideoSocket}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Accept"
            component={Accept}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Login"
            component={Login}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="AcceptPop"
            component={Acceptpop}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Onboarding"
            component={Onboarding}
            options={{ headerShown: false }}
          />
          <Stack.Screen name="Support" component={Support}             options={{ headerShown: false }}
/>
          <Stack.Screen name="ChatHistory" component={ChatHistory}             options={{ headerShown: false }}
/>
          <Stack.Screen name="CallHistory" component={CallHistory}             options={{ headerShown: false }}
/>
          <Stack.Screen name="Earning" component={Earning}            options={{ headerShown: false }}
 />
          <Stack.Screen name="Waitlist" component={Waitlist}            options={{ headerShown: false }}
 />
          <Stack.Screen name="Offers" component={Offers}             options={{ headerShown: false }}
/>
          <Stack.Screen name="Report" component={Report}             options={{ headerShown: false }}
/>
          <Stack.Screen name="Followers" component={Followers}             options={{ headerShown: false }}
/>
          <Stack.Screen name="Review" component={Review}             options={{ headerShown: false }}
/>
          <Stack.Screen name="Profile" component={Profile}             options={{ headerShown: false }}
/>
          <Stack.Screen name="Wallet" component={Wallet}             options={{ headerShown: false }}
/>
          <Stack.Screen name="Trianing" component={Trianing}             options={{ headerShown: false }}
/>
          <Stack.Screen name="Rules" component={Rules}             options={{ headerShown: false }}
/>
          <Stack.Screen name="EditProfile" component={EditProfile}             options={{ headerShown: false }}
/>
          <Stack.Screen
            name="ViewKundli"
            component={ViewKundli}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ChatScreen"
            component={ChatScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen name="VideoCall" component={VideoCall} />
        </Stack.Navigator>
      </NavigationContainer>
    </UserAuthContextProvider>
  );
};

export default App;

const styles = StyleSheet.create({});
