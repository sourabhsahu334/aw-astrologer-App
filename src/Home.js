import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  BackHandler,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import Header from './component/Header';
import Card from './component/Card';
import Colors from './Utitlies/Colors';
import Family from './Utitlies/Family';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Global from './Utitlies/Global';
import theme from './utils/theme';
import Splash from './MainScreen/Splash';
import { http } from './utils/AxiosInstance';
import axios from 'axios';

const Home = () => {
  const [isVoice, setisVoice] = useState(false);
  const [isChat, setisChat] = useState(false);
  const [userId, setuserId] = useState(null);
  const [Data, setData] = useState({});
  const [Rate, setRate] = useState('');
  const [isLoading, setisLoading] = useState(true);
  const [isVideo, setIsVideo] = useState(false);

  const navigation = useNavigation();

  const checkUser = async () => {
    try {
      const value = await AsyncStorage.getItem('userId');
      // const da= await axios.get('https://chat.nakhradekho.com/');
      // console.log(da?.data,"da")
      if (value == null) {
        navigation.navigate('Onboarding');
      } else {
        setuserId(value);
        setisLoading(false);
      }
    } catch (error) {
      console.error('Error checking user:', error);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      checkUser();
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const toggleChat = () => {
    fetch(
      Global.BASE_URL +
        `onlineStatus&status=chat_status&type=${
          isChat ? 'offline' : 'online'
        }&astrologerId=${userId}`,
    );
    setisChat(previousState => !previousState);
  };

  const toggleVoice = () => {
    fetch(
      Global.BASE_URL +
        `onlineStatus&status=call_status&type=${
          isVoice ? 'offline' : 'online'
        }&astrologerId=${userId}`,
    );
    setisVoice(previousState => !previousState);
  };

  const toggleVideo = () => {
    fetch(
      Global.BASE_URL +
        `onlineStatus&status=video_status&type=${
          isVideo ? 'offline' : 'online'
        }&astrologerId=${userId}`,
    ).then((res) => console.log(res?.data)).catch((re) => console.log(re));
    setIsVideo(previousState => !previousState);
  };

  const getRate = () => {
    AsyncStorage.getItem('userId').then(val => {
      fetch(Global.BASE_URL + `homeStatus&astrologerId=${val}`).then(res => {
        res.json().then(data => {
          console.log(data);
          setRate(data.response.rate);
          setisChat(data.response.chat === 'offline' ? false : true);
          setisVoice(data.response.call === 'offline' ? false : true);
          setIsVideo(data.response.video === 'offline' ? false : true);
        });
      });
    });
  };

  useEffect(() => {
    getRate();
  }, []);

  return (
    isLoading ? <Splash /> :
    <>
      <Header navigation={navigation} />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <View
          style={{
            backgroundColor: "#874827",
            width: '95%',
            alignSelf: 'center',
            marginTop: 10,
            paddingHorizontal: 10,
            borderRadius: 10,
            paddingVertical: 10,
          }}>
          <Text
            style={{
              fontSize: 16,
              fontFamily: Family.Regular,
              color: Colors.light,
              marginTop: 5,
              textDecorationLine: 'underline',
              marginLeft: 10,
            }}>
            Important Guidelines:
          </Text>
          <View style={{ width: '95%', alignSelf: 'center', marginTop: 10 }}>
            <Text
              style={{
                fontSize: 13,
                fontFamily: Family.Medium,
                color: Colors.light,
              }}>
              1. Never be rude to any customer.
            </Text>
            <Text
              style={{
                fontSize: 13,
                fontFamily: Family.Medium,
                color: Colors.light,
              }}>
              2. Never share your personal details with any customer.
            </Text>
            <Text
              style={{
                fontSize: 13,
                fontFamily: Family.Medium,
                color: Colors.light,
              }}>
              3. Daily online time must be more than 8 hours, on average.
            </Text>
          </View>
          <TouchableOpacity
            style={{
              backgroundColor: Colors.light,
              paddingVertical: 5,
              width: '27%',
              borderRadius: 5,
              marginTop: 15,
              marginLeft: 10,
            }}
            onPress={() => navigation.navigate('Rules')}>
            <Text
              style={{
                fontSize: 12,
                fontFamily: Family.Medium,
                color: "black",
                textAlign: 'center',
              }}>
              Show More
            </Text>
          </TouchableOpacity>
        </View>
        <View
          style={{
            backgroundColor: Colors.light,
            width: '95%',
            alignSelf: 'center',
            marginTop: 10,
            paddingHorizontal: 10,
            borderRadius: 10,
            paddingVertical: 10,
          }}>
          <Text
            style={{
              fontSize: 16,
              fontFamily: Family.Regular,
              color: theme.colors.background,
              marginTop: 5,
              textDecorationLine: 'underline',
              marginLeft: 10,
            }}>
            Online Controls:
          </Text>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '95%',
              alignSelf: 'center',
              marginVertical: 10,
            }}>
            <Text
              style={{
                fontSize: 14,
                fontFamily: Family.Medium,
                color: Colors.gray,
              }}>
              Chat (₹ {Rate}/min)
            </Text>
            <Switch
              trackColor={{ false: '#767577', true: '#009378' }}
              thumbColor={'#FFFFFF'}
              ios_backgroundColor="#3e3e3e"
              onValueChange={toggleChat}
              value={isChat}
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '95%',
              alignSelf: 'center',
              marginVertical: 10,
            }}>
            <Text
              style={{
                fontSize: 14,
                fontFamily: Family.Medium,
                color: Colors.gray,
              }}>
              Voice Call (₹ {Rate}/min)
            </Text>
            <Switch
              trackColor={{ false: '#767577', true: '#009378' }}
              thumbColor={'#FFFFFF'}
              ios_backgroundColor="#3e3e3e"
              onValueChange={toggleVoice}
              value={isVoice}
            />
          </View>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '95%',
              alignSelf: 'center',
              marginVertical: 10,
            }}>
            <Text
              style={{
                fontSize: 14,
                fontFamily: Family.Medium,
                color: Colors.gray,
              }}>
              Video Call (₹ {Rate}/min)
            </Text>
            <Switch
              trackColor={{ false: '#767577', true: '#009378' }}
              thumbColor={'#FFFFFF'}
              ios_backgroundColor="#3e3e3e"
              onValueChange={toggleVideo}
              value={isVideo}
            />
          </View>
        </View>

        <View
          style={{
            width: '98%',
            alignSelf: 'center',
            flexDirection: 'row',
            flexWrap: 'wrap',
            marginTop: 10,
          }}>
          <Card
            name={'Call'}
            img={require('../assets/images/telephone.png')}
            action={() => navigation.navigate('CallHistory')}
          />
          <Card
            name={'Chat'}
            img={require('../assets/images/chat.png')}
            action={() => navigation.navigate('ChatHistory')}
          />
          <Card
            name={'Wait List'}
            img={require('../assets/images/waiting.png')}
            action={() => navigation.navigate('Waitlist')}
          />
          <Card
            name={'Wallet'}
            img={require('../assets/images/wallet.png')}
            action={() => navigation.navigate('Wallet')}
          />
          <Card
            name={'Followers'}
            img={require('../assets/images/followers.png')}
            action={() => navigation.navigate('Followers')}
          />
          <Card
            name={'Review'}
            img={require('../assets/images/rating.png')}
            action={() => navigation.navigate('Review')}
          />
          <Card
            name={'Profile'}
            img={require('../assets/images/man.png')}
            action={() => navigation.navigate('Profile')}
          />
          <Card
            name={'Training Videos'}
            img={require('../assets/images/video.png')}
            action={() => navigation.navigate('Training')}
          />
          <Card
            name={'Log out'}
            img={require('../assets/images/logout.jpeg')}
            action={() => {
              AsyncStorage.removeItem('userId');
              navigation.navigate('Login');
            }}
          />
        </View>
      </ScrollView>
    </>
  );
};

export default Home;

const styles = StyleSheet.create({});
