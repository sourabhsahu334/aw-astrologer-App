import React, { useState, useEffect, useContext, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  BackHandler,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { UserAuthContext } from '../Context/UserAuthContext';
import Colors from '../Utitlies/Colors';
import { ArrowLeftIcon } from 'react-native-heroicons/solid';
import Family from '../Utitlies/Family';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import Global from '../Utitlies/Global';
import { http } from '../utils/AxiosInstance';
import { RenderIcon } from '../component/RenderIcon';
import theme from '../utils/theme';
import { io } from 'socket.io-client';
import { navigate } from '../../App';
import AsyncStorage from '@react-native-async-storage/async-storage';

const socket = io('https://chat.nakhradekho.com/');

const ChatScreen = ({ navigation, route }) => {
  const [messages, setMessages] = useState([]);
  const { User } = useContext(UserAuthContext);
  const [isInputDisabled, setisInputDisabled] = useState(false);
  const [modal, setmodal] = useState(false);
  const userId = route?.params?.userid;
  const RoomId = route?.params?.RoomId || 'roomid12';
  const [data, setData] = useState();
  const Navigation = useNavigation();
  const typingTimeoutRef = useRef(null);
  const [typing, setTyping] = useState(false);
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef(null);

  useEffect(() => {
    socket.emit('join', RoomId);
    console.log('Joined room:', RoomId);
    socket.on('typing', ({ roomId, isTyping }) => {
      if (roomId === RoomId) {
        setTyping(isTyping);
        console.log(`${isTyping ? 'typing...' : 'not typing.'}`);
      }
    });

    return () => {
      socket.off('typing');
      socket.emit('leave', RoomId);
    };
  }, [RoomId, userId]);

  const handleSend = async () => {
    if (inputText.trim()) {
      const newMessage = {
        _id: Date.now().toString(),
        text: inputText,
        createdAt: new Date(),
        user: { _id: User },
      };
      firestore()
        .collection('Room')
        .doc(RoomId)
        .collection('Message')
        .add({ ...newMessage, createdAt: firestore.FieldValue.serverTimestamp() }).then(async (re) => {
          socket.emit('stop-typing', RoomId, userId);
          setInputText('');
          const snapshot = await firestore().collection('Room').doc(RoomId).collection('Message').orderBy('createdAt', 'asc').get();
          const allMessages = snapshot.docs.map((snap) => {
            const data = snap.data();
            return {
              _id: snap.id,
              ...data,
              createdAt: data.createdAt?.toDate() || new Date(),
            };
          });
          setMessages(allMessages);
        });
    }
  };

  const handleTyping = (text) => {
    setInputText(text);
    if (text.length > 0) {
      socket.emit('typing', RoomId);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop-typing', RoomId);
      }, 2000);
    } else {
      socket.emit('stop-typing', RoomId);
    }
  };

  useEffect(() => {
    const checkAndSendWelcomeMessage = async () => {
      const welcomeMessageSent = await AsyncStorage.getItem(`welcomeMessageSent_${RoomId}`);
      if (data && !welcomeMessageSent) {
        const welcomeMessageData = {
          _id: '1',
          text: `name: ${data.name}, gender: ${data.gender}, DOB: ${data?.dob}, TOB: ${data?.tob}, Place of birth: ${data?.pob}`,
          createdAt: new Date(),
          user: { _id: 2, name: 'Vedic Astro' },
        };
        await firestore()
          .collection('Room')
          .doc(RoomId)
          .collection('Message')
          .add({ ...welcomeMessageData, createdAt: firestore.FieldValue.serverTimestamp() });
        await AsyncStorage.setItem(`welcomeMessageSent_${RoomId}`, 'true');
      }
    };

    checkAndSendWelcomeMessage();
  }, [data, RoomId]);

  useEffect(() => {
    getProfile();
  }, []);

  useEffect(() => {
    if (!RoomId) return;

    const unsubscribeMessages = firestore()
      .collection('Room')
      .doc(RoomId)
      .collection('Message')
      .orderBy('createdAt', 'asc')
      .onSnapshot(
        (snapshot) => {
          console.log("Firestore snapshot received. Docs count:", snapshot.docs.length);
          const allMessages = snapshot.docs.map((snap) => {
            const data = snap.data();
            console.log("Raw Firestore doc data:", data);
            return {
              _id: snap.id,
              ...data,
              createdAt: data.createdAt?.toDate() || new Date(),
            };
          });
          console.log("Processed messages:", allMessages);
          setMessages(allMessages);
        },
        (error) => {
          console.error("Firestore error:", error);
        }
      );

    return () => {
      console.log("Unsubscribing from RoomId:", RoomId);
      unsubscribeMessages();
    };
  }, [RoomId]);

  const fetchDataWithRetry = async (retries = 3) => {
    for (let i = 0; i < retries; i++) {
      console.log(i);
      try {
        const snapshot = await firestore().collection('Room').doc(RoomId).collection('Message').orderBy('createdAt', 'asc').get();
        const allMessages = snapshot.docs.map((snap) => {
          const data = snap.data();
          return {
            _id: snap.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
          };
        });
        setMessages(allMessages);
        break;
      } catch (error) {
        console.error('Firestore error:', error);
        if (i < retries - 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait before retrying
        } else {
          throw error;
        }
      }
    }
  };

  const fetchChatStatusWithRetry2 = async (retries = 3) => {
    for (let i = 0; i < retries; i++) {
      try {
        const unsubscribeStatus = firestore()
          .collection('Room')
          .doc(RoomId)
          .onSnapshot((documentSnapshot) => {
            if (documentSnapshot.exists) {
              const { chatStatus } = documentSnapshot.data();
              if (chatStatus === 'completed') {
                setisInputDisabled(true);
              }
            }
          });
        return unsubscribeStatus;
      } catch (error) {
        console.error('Firestore error:', error);
        if (i < retries - 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait before retrying
        } else {
          throw error;
        }
      }
    }
  };

  // useEffect(()=>{

  // },[roomId])

  useEffect(() => {
    if (!RoomId) return;
    setInterval(() => {
      fetchDataWithRetry();
      fetchChatStatusWithRetry2();
    }, 2000);
  
  }, [RoomId, typing]);

  useEffect(() => {
    if (!RoomId) return;

    const unsubscribeStatus = firestore()
      .collection('Room')
      .doc(RoomId)
      .onSnapshot((documentSnapshot) => {
        if (documentSnapshot.exists) {
          const { chatStatus } = documentSnapshot.data();
          if (chatStatus === 'completed') {
            setisInputDisabled(true);
          }
        }
      });

    return () => unsubscribeStatus();
  }, [RoomId]);

  const getProfile = async () => {
    try {
      const response = await http.get('/', {
        params: {
          method: 'viewKundli',
          roomId: RoomId,
        },
      });
      setData(response?.data?.response);
    } catch (error) {
      console.log(error);
    }
  };

  const [kundalimodal, setKundalimodal] = useState(false);

  const viewkundli = async () => {
    try {
      const response = await http.get('/', {
        params: {
          method: 'viewKundli',
          roomId: RoomId,
        },
      });
      const data = response.data;
      navigate('ViewKundli', {
        name: data.response.name,
        gender: data.response.gender,
        dob: data.response.dob,
        tob: data.response.tob,
        pob: data.response.pob,
        lat: data.response.lat,
        lon: data.response.lon,
        type: 'chat',
        roomId: RoomId,
        userId: userId,
      });
    } catch (error) {
      console.log(error, 'kundli view error');
    }
  };

  useEffect(() => {
    const backAction = () => {
      if (!modal) {
        navigation.navigate('Home');
      }
      return true; // This prevents default back behavior
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, [navigation]);

  const renderInputToolbar = () => {
    return isInputDisabled ? (
      <View style={styles.disabledInput}>
        <Text style={styles.disabledText}>This is an automated messages. Chat has been ended.</Text>
      </View>
    ) : (
      <View style={styles.inputToolbar}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={handleTyping}
          multiline={true}
          placeholder="Type a message"
          placeholderTextColor="rgba(0,0,0,.5)"
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <RenderIcon iconfrom="MaterialIcons" iconName="send" iconColor="orange" iconSize={20} />
        </TouchableOpacity>
      </View>
    );
  };

  const renderMessage = ({ item }) => {
    const isCurrentUser = item.user?._id === User;
    return (
      <View style={[styles.messageContainer, isCurrentUser ? styles.rightMessage : styles.leftMessage]}>
        <Text style={[styles.messageText, isCurrentUser ? styles.rightMessageText : styles.leftMessageText]}>
          {item.text}
        </Text>
        <Text style={[styles.messageTime, isCurrentUser ? styles.rightMessageTime : styles.leftMessageTime]}>
          {item.createdAt?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  useEffect(() => {
    if (flatListRef.current) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  return (
    <>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => navigation.navigate('Home')}>
            <ArrowLeftIcon color={Colors.dark} size={24} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerText}>{data?.name}</Text>
            {typing && <Text style={styles.typingText}>Typing..</Text>}
          </View>
        </View>
        <TouchableOpacity style={styles.viewKundliButton} onPress={viewkundli}>
          <Text style={styles.viewKundliText}>View Kundli</Text>
        </TouchableOpacity>
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={{ flex: 1 }}>
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item?._id}
            contentContainerStyle={styles.messagesContainer}
            onContentSizeChange={() => flatListRef.current.scrollToEnd({ animated: true })}
          />
          {renderInputToolbar()}
        </View>
      </KeyboardAvoidingView>
      <Modal animationType="slide" transparent={true} visible={modal} onRequestClose={() => { }}>
        <View style={styles.centeredView}>
          <View style={styles.modalView}>
            <TouchableOpacity onPress={() => setmodal(false)} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>x</Text>
            </TouchableOpacity>
            <Text style={styles.modalText}>Your Chat Session has been Completed!</Text>
            <Image
              source={{
                uri: 'https://images.pexels.com/photos/1557843/pexels-photo-1557843.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
              }}
              style={styles.modalImage}
            />
            <Text style={styles.modalNameText}>Ashutosh Tiwari</Text>
            <TouchableOpacity
              onPress={() => {
                navigation.navigate('Waitlist');
                setmodal(false);
              }}
              style={styles.checkWaitlistButton}
            >
              <Text style={styles.checkWaitlistText}>Check Waitlist</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light,
  },
  header: {
    backgroundColor: Colors.light,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTextContainer: {
    marginLeft: 12,
  },
  headerText: {
    fontSize: 16,
    color: Colors.gray,
    fontFamily: Family.Medium,
  },
  typingText: {
    fontSize: 11,
    marginTop: -2,
    color: 'black',
  },
  viewKundliButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
    justifyContent: 'center',
  },
  viewKundliText: {
    fontSize: 12,
    textAlign: 'center',
    fontFamily: Family.Medium,
    color: 'black',
  },
  messagesContainer: {
    padding: 10,
  },
  messageContainer: {
    marginVertical: 5,
    padding: 10,
    borderRadius: 10,
  },
  rightMessage: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
  },
  leftMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,.1)',
  },
  messageText: {
    fontSize: 16,
  },
  rightMessageText: {
    color: 'black',
  },
  leftMessageText: {
    color: Colors.dark,
  },
  messageTime: {
    fontSize: 12,
    marginTop: 5,
  },
  rightMessageTime: {
    color: Colors.dark,
  },
  leftMessageTime: {
    color: Colors.dark,
  },
  inputToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    marginBottom: 30,
  },
  input: {
    flex: 1,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 10,
    paddingBottom: 10,
    color: 'black',
  },
  sendButton: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderRadius: 5,
    marginRight: 10,
    height: 45,
  },
  disabledInput: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 10,
    marginTop: -10,
    padding: 10,
  },
  disabledText: {
    color: 'red',
    textAlign: 'justify',
    fontSize: 13,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
  },
  modalView: {
    backgroundColor: 'white',
    borderRadius: 10,
    marginHorizontal: 15,
    padding: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },
  closeButton: {
    position: 'absolute',
    top: 5,
    right: 15,
  },
  closeButtonText: {
    color: Colors.gray,
    fontSize: 20,
    fontWeight: '700',
  },
  modalText: {
    color: Colors.gray,
    fontSize: 12,
    fontWeight: '700',
    marginVertical: 10,
  },
  modalImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
  },
  modalNameText: {
    color: Colors.gray,
    fontSize: 15,
    fontWeight: '700',
    marginVertical: 10,
  },
  checkWaitlistButton: {
    backgroundColor: Colors.primary,
    width: '100%',
    paddingVertical: 15,
    borderRadius: 30,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  checkWaitlistText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
});
