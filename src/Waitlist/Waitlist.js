import {
  FlatList,
  StyleSheet,
  Text,
  View,
  Image,
  TextInput,
  TouchableOpacity,
  Modal,
} from 'react-native';
import React, { useState, useEffect, useContext } from 'react';
import WaitItem from './WaitItem';
import Global from '../Utitlies/Global';
import { UserAuthContext } from '../Context/UserAuthContext';
import Loader from '../component/Loader';
import Family from '../Utitlies/Family';
import Colors from '../Utitlies/Colors';
import firestore from '@react-native-firebase/firestore';
import Nodatafound from '../component/Nodatafound';
import Backheader from '../Backheader';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Waitlist = ({ navigation }) => {
  const [Loading, setLoading] = useState(false);
  const [modal, setmodal] = useState(false);
  const [RoomId, setRoomId] = useState('');
  const { User } = useContext(UserAuthContext);
  const [Data, setData] = useState([]);

  const getWaitList = async () => {
    setLoading(true);
    const value = await AsyncStorage.getItem('userId');
    try {
      const response = await fetch(
        Global.BASE_URL + `astrologerWaitList&astrologerId=${value}`
      );
      const data = await response.json();
      setData(data.response);
      console.log(data.response, "waitlist");
    } catch (error) {
      console.log("Error fetching waitlist", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    getWaitList();
  }, []);

  const getDoucumentId = async () => {
    const storedUserId = await AsyncStorage.getItem('userId');
    setmodal(true);
    firestore()
      .collection('astrologer')
      .doc(User)
      .collection('connection')
      .where('userId', '==', storedUserId)
      .get()
      .then((documentSnapshot) => {
        documentSnapshot.docs.forEach(async (docSnap) => {
          const docData = docSnap.data();
          const { AstrologerId, userId, id } = docData;
          const generatedRoomId = 'txn' + Math.floor(Math.random() * 100000000);
          setRoomId(generatedRoomId);
          await fetch(
            `https://vaidikworldastrology.com/api/activity.php?method=chatRequest&userId=${userId}`
          );
          const connectionRef = firestore()
            .collection('user')
            .doc(userId)
            .collection('connection');
          const newRef = connectionRef.doc();
          newRef.set({
            userId: userId,
            RoomId: generatedRoomId,
            id: newRef.id,
            astrologerDocumentid: id,
            AstrologerId: AstrologerId,
            createdAt: firestore.FieldValue.serverTimestamp(),
          });
        });
      });
  };

  useEffect(() => {
    let unsubscribe = () => {};
    if (RoomId) {
      // Only subscribe if RoomId is valid (non-empty)
      unsubscribe = firestore()
        .collection('Room')
        .doc(RoomId)
        .onSnapshot((docSnapshot) => {
          const docData = docSnapshot.data();
          if (docData) {
            const { RoomId, AstrologerId, userId, chatStatus } = docData;
            navigation.navigate('ChatScreen', {
              chatStatus: chatStatus,
              RoomId: RoomId,
              AstrologerId: AstrologerId,
              userId: userId,
            });
          }
        });
    }
    return () => {
      unsubscribe();
    };
  }, [RoomId, navigation]);

  return (
    <>
      {Loading ? (
        <View style={styles.loaderContainer}>
          <Loader isLoading={Loading} />
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <Backheader />
          <View style={styles.listContainer}>
            <FlatList
              ListEmptyComponent={<Nodatafound />}
              data={Data}
              renderItem={({ item }) => {
                return (
                  <WaitItem
                    item={item}
                    navigation={navigation}
                    getDoucumentId={getDoucumentId}
                    getWaitList={getWaitList}
                  />
                );
              }}
            />
          </View>

          <Modal
            animationType="slide"
            transparent={true}
            visible={modal}
            onRequestClose={() => {
              setmodal(!modal);
            }}
          >
            <View style={styles.centeredView}>
              <View style={styles.modalView}>
                <Text style={styles.modalText}>
                  Wait for Response
                </Text>
                <Image
                  source={{
                    uri: 'https://cdn3.vectorstock.com/i/1000x1000/23/22/new-woman-avatar-icon-flat-vector-19152322.jpg',
                  }}
                  style={styles.modalImage}
                />
                <Text style={styles.modalName}>
                  Priyanshu Raghuvanshi
                </Text>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={() => setmodal(false)}
                >
                  <Text style={styles.modalButtonText}>
                    Okay
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </View>
      )}
    </>
  );
};

export default Waitlist;

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    width: '95%',
    alignSelf: 'center',
    marginVertical: 5,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
  },
  modalView: {
    margin: 10,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 35,
  },
  modalText: {
    fontSize: 14,
    fontFamily: Family.Medium,
    color: Colors.gray,
    textAlign: 'center',
  },
  modalImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    resizeMode: 'cover',
    alignSelf: 'center',
    marginVertical: 10,
  },
  modalName: {
    fontSize: 14,
    fontFamily: Family.SemiBold,
    color: Colors.gray,
    textAlign: 'center',
    marginVertical: 10,
  },
  modalButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 8,
    width: '40%',
    borderRadius: 5,
    marginTop: 5,
    alignSelf: 'center',
  },
  modalButtonText: {
    fontSize: 11,
    fontFamily: Family.Medium,
    color: Colors.light,
    textAlign: 'center',
  },
});
