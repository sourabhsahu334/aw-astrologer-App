import { View, Text, TouchableOpacity, StyleSheet, Image, ActivityIndicator, ToastAndroid } from 'react-native';
import React, { useEffect, useState } from 'react';
import { globalStyles } from './utils/GlobalStyles';
import theme from './utils/theme';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Global from './Utitlies/Global';
import { RenderIcon } from './component/RenderIcon';
import firestore from '@react-native-firebase/firestore';

export const sendNotification = async (token, roomid, astrologerId, loggerToken, type, docid, name) => {
  try {
    const access = await axios.get("https://radicalone.co.in/vedicastro/token.php");
    const access_token = access?.data?.access_token;

    const notification = {
      title: 'Request',
      body: `Astrologer ${name} has accepted for ${type}`,
    };

    const data = {
      message: {
        token: token,
        notification: notification,
        data: {
          roomId: roomid,
          astrologerId: astrologerId,
          loggerToken: loggerToken,
          id: docid,
          type: type,
        },
      },
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${access_token}`,
    };

    const response = await axios.post('https://fcm.googleapis.com/v1/projects/astro-d96c1/messages:send', data, { headers });
    console.log('Notification sent successfully:', response.data);
  } catch (error) {
    console.error('Error sending notification:', error.response ? error.response.data?.error?.details : error.message);
  }
};

const Acceptpop = ({ route, navigation }) => {
  const { userId, type, token, roomId, docid } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [myData, setMyData] = useState(null);
  const [myOwnToken, setMyOwnerToken] = useState(null);
  const [astrologerId, setAstrologerId] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('token');
        setMyOwnerToken(storedToken);

        const storedUserId = await AsyncStorage.getItem('userId');
        setAstrologerId(storedUserId);

        const { data } = await axios.get(Global.BASE_URL + `myProfiles&astrologerId=${storedUserId}`);
        setMyData(data.response);

        const userResponse = await axios.get(`https://vaidikworldastrology.com/api/activity.php?method=myProfile&userId=${userId}`);
        setUser(userResponse.data.response);

        setLoading(false);
      } catch (error) {
        console.error('Error fetching data:', error);
        setLoading(false);
      }
    };

    fetchData();
  }, [userId]);

  const acceptByAstrologer = async () => {
    try {
      setLoading(true);

      await axios.get(`https://vaidikworldastrology.com/api/astrologer.php?method=astrologerOngoing&astrologerId=${astrologerId}&ongoing=1`);
      await sendNotification(token, roomId, astrologerId, myOwnToken, type, docid, myData?.name);
      // return navigation.navigate("VideoScreen", { RoomId: roomId, userid: userId });

      if (type === 'call') {
        navigation.navigate("CallScreen", { RoomId: roomId, userid: userId });
      } else if (type === 'video') {
        navigation.navigate("VideoScreen", { RoomId: roomId, userid: userId });
      } else if (type === "chat") {
        navigation.navigate("ChatScreen", { RoomId: roomId, userid: userId });
      }
    } catch (error) {
      console.error('Error accepting request:', error);
    } finally {
      setLoading(false);
      // navigation.navigate("ChatScreen", );

    }
  };

  return (
    <View style={[globalStyles.container2, { justifyContent: "center", alignItems: "center" }]}>
      <View style={{ height: 250, width: 330, borderRadius: 20, padding: 15, backgroundColor: theme.colors.Yellow, alignItems: "center", justifyContent: "space-around" }}>
        <Text style={[globalStyles.text2, { fontSize: 16 }]}>
          {type === 'call' ? "Call" : type === 'video' ? "Video Call" : "Chat"} Request From User {user?.name || "Test name"}
        </Text>
        {type === 'call' ? (
          <Image style={{ height: 50, width: 50 }} source={require("../assets/images/telephone.png")} />
        ) : type === 'video' ? (
          <RenderIcon iconColor="red" iconName="video" iconSize={40} iconfrom="MaterialCommunityIcons" />
        ) : (
          <Image style={{ height: 50, width: 50 }} source={require("../assets/images/chat.png")} />
        )}
        {loading ? (
          <View style={{ marginVertical: 10 }}>
            <Text style={[globalStyles.text]}>Waiting for fetching the data</Text>
            <ActivityIndicator size="large" style={{ marginLeft: "auto", marginRight: "auto" }} />
          </View>
        ) : (
          <View style={[globalStyles.rowflex]}>
            <TouchableOpacity onPress={() => { navigation.replace("Home"); setLoading(false); }} style={[styles.button]}>
              <Text style={[globalStyles.text]}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={acceptByAstrologer} style={[styles.button]}>
              <Text style={[globalStyles.text]}>Accept</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 10,
    backgroundColor: "white",
    height: 40,
    width: 120,
    justifyContent: "center",
    alignItems: "center"
  }
});

export default Acceptpop;
