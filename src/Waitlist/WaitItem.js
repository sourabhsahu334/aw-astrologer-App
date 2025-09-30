import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
  ToastAndroid,
  Modal,
} from 'react-native';
import React, { useContext, useEffect, useState, useRef } from 'react';
import Colors from '../Utitlies/Colors';
import Family from '../Utitlies/Family';
import Global from '../Utitlies/Global';
import { UserAuthContext } from '../Context/UserAuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import theme from '../utils/theme';
import { globalStyles } from '../utils/GlobalStyles';
import { http } from '../utils/AxiosInstance';
import { sendNotification } from '../Acceptpop';
import axios from 'axios';
import ChatScreen from '../Chat/ChatScreen';

const WaitItem = ({ item, navigation, getDoucumentId, getWaitList }) => {
  const { User } = useContext(UserAuthContext);
  const [data, setData] = useState(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Fetch profile data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(
          Global.BASE_URL + `myProfiles&astrologerId=${User}`
        );
        if (isMounted.current) {
          setData(response.data.response);
        }
      } catch (error) {
        console.log('Error fetching profile:', error);
      }
    };
    fetchData();
  }, [User]);

  const Reject = async (chatId) => {
    try {
      const response = await fetch(
        Global.BASE_URL + `rejectWaitlist&chatId=${chatId}&astrologerId=${User}`
      );
      const result = await response.json();
      if (result.response.status === 1) {
        ToastAndroid.show('Request has been declined.', ToastAndroid.SHORT);
      }
      getWaitList();
    } catch (error) {
      console.log('Error rejecting waitlist:', error);
    }
  };

  const onaccept = async () => {
    // Prevent multiple calls if navigation is already in progress
    if (isNavigating) return;
    setIsNavigating(true);

    try {
      await sendNotification(
        item.userToken,
        item.roomId,
        User,
        item.astrologerToken,
        item.type || 'call',
        null,
        data?.name
      );

      const type = item?.type;
      const roomId = item?.roomId;
      const userId = 1; // Replace with actual user id if needed
      // navigation.navigate("ChatScreen", { RoomId: roomid, userid: userid });

      // Show modal after starting
      // setModalVisible(true);
      if (type === 'call') {
        navigation.navigate("CallScreen", { RoomId: roomId, userid: userId });
      } else if (type === 'video') {
        navigation.navigate("VideoScreen", { RoomId: roomId, userid: userId });
      } else if (type === "chat") {
        navigation.navigate("ChatScreen", { RoomId: roomId, userid: userId });
      }

    } catch (error) {
      console.log('Error in onaccept:', error);
    } finally {
      if (isMounted.current) {
        setIsNavigating(false);
      }
    }
  };

  const viewkundli = async () => {
    try {
      const response = await http.get('/', {
        params: {
          method: 'viewKundli',
          roomId: item.roomId,
        },
      });
      const responseData = response.data;
      // Delay navigation slightly as well
      setTimeout(() => {
        navigation.navigate('ViewKundli', {
          name: responseData.response.name,
          gender: responseData.response.gender,
          dob: responseData.response.dob,
          tob: responseData.response.tob,
          pob: responseData.response.pob,
          lat: responseData.response.lat,
          lon: responseData.response.lon,
        });
      }, 100);
    } catch (error) {
      console.log('Error viewing kundli:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.infoText}>Name: {item.name}</Text>
        <Text style={styles.infoText}>Time: {item.date}</Text>
        <Text style={styles.infoText}>Status: {item.status}</Text>
        <Text style={styles.infoText}>Type: {item.type}</Text>
        <View style={styles.clockContainer}>
          <Image
            source={require('../../assets/images/sand-clock.png')}
            style={styles.clockImage}
          />
        </View>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.declineButton}
            onPress={() => Reject(item.chatId)}>
            <Text style={styles.buttonText}>Decline</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.startButton} onPress={onaccept}>
            <Text style={styles.buttonText}>Start</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={viewkundli} style={styles.kundliButton}>
          <Text style={[globalStyles.text2]}>View Kundali</Text>
        </TouchableOpacity>
      </View>

      {/* Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => {
          setModalVisible(!modalVisible);
        }}>
        <View style={styles.centeredView}>
          <ChatScreen navigation={navigation} userid={item?.userid} roomId={item?.roomId} />
        </View>
      </Modal>
    </View>
  );
};

export default WaitItem;

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.light,
    borderRadius: 5,
    padding: 10,
    shadowOffset: { width: 5, height: 5 },
    elevation: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 5,
  },
  infoText: {
    fontSize: 14,
    fontFamily: Family.Medium,
    color: Colors.gray,
  },
  clockContainer: {
    position: 'absolute',
    top: 10,
    right: 30,
  },
  clockImage: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '95%',
    marginTop: 15,
  },
  declineButton: {
    backgroundColor: Colors.secprimary,
    paddingVertical: 5,
    width: '45%',
    borderRadius: 5,
  },
  startButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 5,
    width: '45%',
    borderRadius: 5,
  },
  buttonText: {
    fontSize: 14,
    fontFamily: Family.Medium,
    color: Colors.light,
    textAlign: 'center',
  },
  kundliButton: {
    width: '95%',
    backgroundColor: theme.colors.Yellow,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 5,
    marginTop: 10,
    borderRadius: 5,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalView: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalText: {
    fontSize: 16,
    fontFamily: Family.Medium,
    color: Colors.gray,
    marginBottom: 20,
  },
  closeButton: {
    backgroundColor: Colors.primary,
    padding: 10,
    borderRadius: 5,
  },
  closeButtonText: {
    color: Colors.light,
    fontSize: 14,
    fontFamily: Family.Medium,
  },
});
