import React, { useEffect, useRef, useState } from 'react';
import { 
  View, 
  Button, 
  StyleSheet, 
  TouchableOpacity, 
  Text, 
  Alert, 
  Dimensions, 
  Modal, 
  BackHandler
} from 'react-native';
import { 
  RTCPeerConnection, 
  RTCSessionDescription, 
  RTCIceCandidate, 
  mediaDevices, 
  RTCView 
} from 'react-native-webrtc';
import io from 'socket.io-client';
import { RenderIcon } from './component/RenderIcon';
import Icon from 'react-native-vector-icons/MaterialIcons';
import InCallManager from 'react-native-incall-manager';

// Utility imports
import Global from './Utitlies/Global';
import Header from './component/Header';
import { globalStyles } from './utils/GlobalStyles';
import theme from './utils/theme';
import axios from 'axios';
import KundliDetails from './KundaliModal';
import { CustomButton } from './component/CustomButton';

// Configuration Constants
const SOCKET_URL = 'https://chat.nakhradekho.com/'
const { width, height } = Dimensions.get('window');

// ICE Server Configuration
const ICE_SERVERS = {
  iceServers: [
    // Google STUN servers
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },

    // Additional TURN servers
    {
      urls: 'turn:relay1.expressturn.com:3478',
      username: 'efUTI8M5L5INDIMTSO',
      credential: 'bW288gea8oLfZ4Cw',
    },
    {
      urls: 'turn:numb.viagenie.ca',
      credential: 'muazkh',
      username: 'webrtc@live.com',
    }
  ],
};

const VideoSocket = ({ route, navigation }) => {
  // State Variables
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [roomId, setRoomId] = useState(route?.params?.RoomId || 'roomid123');
  const [modal, setModal] = useState(true);
  const [showkundali,setShowkundali]=useState(false)
  const [kundali,setKundali]=useState({})
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('Connecting');
  const [userData, setUserData] = useState(null);
  const [wait,setWait]=useState(6)
  const userId = route?.params?.userid

  // Refs
    const getProfile = async () => {
    const response = await fetch(
      `https://vaidikworldastrology.com/api/activity.php?method=myProfile&userId=${userId}`,
    );
    const data = await response.json();
    setUserData(data.response);
  };

  const socketRef = useRef(null);
  const peerConnectionRef = useRef(null);
  useEffect(() => {
    const interval = setInterval(() => {
      setWait((prevWait) => {
        if (prevWait > 0) {
          console.log(prevWait);
          return prevWait - 1;
        }
        return prevWait;
      });
    }, 1000);
  
    // Cleanup interval on component unmount
    return () => clearInterval(interval);
  }, []);

  // Initialize Socket and Peer Connection
  useEffect(() => {
    // Initialize socket
    console.log('sdf')
    socketRef.current = io(SOCKET_URL);

    // Initialize peer connection
    peerConnectionRef.current = new RTCPeerConnection(ICE_SERVERS);

    // Socket event listeners
    setupSocketListeners();

    // Peer connection event listeners
    setupPeerConnectionListeners();

    // Start local stream
    startLocalStream();

    // Cleanup on component unmount
    return () => {
      cleanupConnection();
    };
  }, [roomId]);

  // Setup Socket Event Listeners
  const setupSocketListeners = () => {
    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Socket connected');
      joinRoom();
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      setConnectionStatus('Disconnected');
    });

    socket.on('offer', handleReceiveOffer);
    socket.on('answer', handleReceiveAnswer);
    socket.on('ice-candidate', handleReceiveIceCandidate);
    socket.on('user-left', handleUserLeft);
  };

  // Setup Peer Connection Listeners
  const setupPeerConnectionListeners = () => {
    const peerConnection = peerConnectionRef.current;

    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('ice-candidate', {
          roomId,
          candidate: event.candidate
        });
      }
    };

    peerConnection.onconnectionstatechange = () => {
      switch (peerConnection.connectionState) {
        case 'connected':
          setConnectionStatus('Connected');
          break;
        case 'disconnected':
          setConnectionStatus('Disconnected');
          reconnectPeerConnection();
          break;
        case 'failed':
          setConnectionStatus('Connection Failed');
          reconnectPeerConnection();
          break;
      }
    };

    peerConnection.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
      }
    };
  };

  // Start Local Media Stream
  const startLocalStream = async () => {
    try {
      const stream = await mediaDevices.getUserMedia({
        audio: true,
        video: true
      });
      
      setLocalStream(stream);
      stream.getTracks().forEach(track => {
        peerConnectionRef.current.addTrack(track, stream);
      });
    } catch (error) {
      console.error('Error starting local stream:', error);
      Alert.alert('Media Access Error', 'Could not access camera or microphone');
    }
  };

  useEffect(()=>{
  getProfile()
  },[])

  // Join Room
  const joinRoom = () => {
    socketRef.current.emit('join', roomId);
  };

  // Initiate Call
  const initiateCall = async () => {
    try {
      const peerConnection = peerConnectionRef.current;
      const offer = await peerConnection.createOffer();
      
      await peerConnection.setLocalDescription(offer);
      socketRef.current.emit('offer', { 
        roomId, 
        offer 
      });
    } catch (error) {
      console.error('Call initiation error:', error);
    }
  };

  // Handle Received Offer
  const handleReceiveOffer = async (data) => {
    try {
      const peerConnection = peerConnectionRef.current;
      await peerConnection.setRemoteDescription(
        new RTCSessionDescription(data.offer)
      );
      
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      
      socketRef.current.emit('answer', { 
        roomId, 
        answer 
      });
    } catch (error) {
      console.error('Offer handling error:', error);
    }
  };

  // Handle Received Answer
  const handleReceiveAnswer = async (data) => {
    try {
      await peerConnectionRef.current.setRemoteDescription(
        new RTCSessionDescription(data.answer)
      );
    } catch (error) {
      console.error('Answer handling error:', error);
    }
  };

  // Handle ICE Candidates
  const handleReceiveIceCandidate = (data) => {
    try {
      const candidate = new RTCIceCandidate(data.candidate);
      peerConnectionRef.current.addIceCandidate(candidate);
    } catch (error) {
      console.error('ICE candidate error:', error);
    }
  };

  // Reconnect Peer Connection
  const reconnectPeerConnection = async () => {
    // Close the old connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    
    // Create a new peer connection and set up listeners
    peerConnectionRef.current = new RTCPeerConnection(ICE_SERVERS);
    setupPeerConnectionListeners();
    
    // Reinitialize the local stream (get fresh audio and video tracks)
    try {
      const newStream = await mediaDevices.getUserMedia({ audio: true, video: true });
      setLocalStream(newStream);
      
      // Add both audio and video tracks to the peer connection
      newStream.getTracks().forEach(track => {
        console.log(`Adding track: ${track.kind}`); // Debugging line
        peerConnectionRef.current.addTrack(track, newStream);
      });
      
      // Reinitiate the call after reattaching fresh tracks
      initiateCall();
    } catch (error) {
      console.error('Error reinitializing local stream:', error);
    }
  };

  // Handle User Left
  const handleUserLeft = () => {
    Alert.alert('Call Ended', 'The other user has left the call');
    cleanupConnection();
  };

  // Clean Up Connection
  const cleanupConnection = async() => {
    // Close peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }

    // Stop local stream tracks
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }

    // Disconnect socket
  

    socketRef.current.emit('leave', roomId);
    // Navigate back
    try {
      await axios.get(`https://vaidikworldastrology.com/api/astrologer.php?method=astrologerOngoing&astrologerId=1&ongoing=0`);

    } catch (error) {
    console.log(error)      
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    navigation.replace('Home');
  };

  // Toggle Speaker
  const toggleSpeaker = () => {
    const newSpeakerState = !isSpeakerOn;
    setIsSpeakerOn(newSpeakerState);
    InCallManager.setSpeakerphoneOn(newSpeakerState);
  };
  
  useEffect(() => {
    const backAction = () => {
      Alert.alert(
        "End Call",
        "Do you want to end this call?",
        [
          {
            text: "Cancel",
            onPress: () => null,
            style: "cancel",
          },
          {
            text: "Yes",
            onPress: async() => {
              await cleanupConnection()
              navigation.goBack()}, // Navigate back if confirmed
          },
        ]
      );
      return true; // Prevents default back action
    };
  
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );
  
    return () => backHandler.remove();
  }, [navigation]);
  

  // View Kundli
  const viewKundli = async () => {
    try {
      const response = await fetch(
        Global.BASE_URL + `viewKundli&roomId=${roomId}&type="call`
      );
      const data = await response.json();
      setKundali(data)
      setShowkundali(true)
      return
      navigation.navigate('ViewKundli', {
        name: data.response.name,
        gender: data.response.gender,
        dob: data.response.dob,
        tob: data.response.tob,
        pob: data.response.pob,
        lat: data.response.lat,
        lon: data.response.lon,
      });
    } catch (error) {
      console.error('Kundli fetch error:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={globalStyles.text}>
          {userData?.name || 'Connecting...'}
        </Text>
        <CustomButton style={{height:38}} text={'View Kundli'} width={'40%'} onPressfuntion={()=>viewKundli()}/>
        {/* <Button title="View Kundli" onPress={viewKundli} /> */}
      </View>

      {/* Connection Status */}
      <Text style={styles.connectionStatus}>
        Status: {connectionStatus}
      </Text>

      {/* Local Stream */}
      {localStream && (
        <RTCView 
          streamURL={localStream.toURL()} 
          style={styles.localStream} 
        />
      )}

      {/* Remote Stream */}
      {remoteStream && (
        <RTCView 
          streamURL={remoteStream.toURL()} 
          style={styles.remoteStream} 
        />
      )}
      {/* {connectionStatus!=="Connected"&&} */}
 {connectionStatus!=="Connected"&&(!wait?<TouchableOpacity 
          onPress={initiateCall} 
          style={styles.startCallButton}
        >
          <Text style={styles.buttonText}>Click Here On Start Call</Text>
        </TouchableOpacity>:<Text style={[globalStyles.text,{color:'white',marginRight:'auto',marginLeft:'auto',marginTop:'auto',marginBottom:'auto',}]}>Waiting for user to join</Text>)}
      {/* Call Controls */}
      <View style={styles.controlsContainer}>
       

        <TouchableOpacity 
          onPress={cleanupConnection} 
          style={styles.endCallButton}
        >
          <RenderIcon 
            iconColor="white" 
            iconfrom="MaterialIcons" 
            iconSize={30} 
            iconName="call-end"
          />
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={toggleSpeaker} 
          style={styles.speakerButton}
        >
          <Icon 
            name={isSpeakerOn ? "volume-up" : "volume-off"} 
            size={20} 
            color="white" 
          />
        </TouchableOpacity>
      </View>

      {/* Disclaimer Modal */}
      <Modal 
        transparent={true} 
        visible={modal} 
        onRequestClose={() => setModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Disclaimer</Text>
            <Text style={styles.modalText}>
              For quality and service improvement, your video/voice calls may be recorded. 
              We prioritize your privacy and ensure your data remains secure.
            </Text>
            
            <TouchableOpacity 
              style={styles.modalButton} 
              onPress={() => setModal(false)}
            >
              <Text style={globalStyles.text}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal 
       transparent={true} 
       visible={showkundali} 
       onRequestClose={() => setShowkundali(false)}>
        {kundali?.response?.dob&&
                <KundliDetails modal={showkundali} lat={kundali?.response?.lat} gender={kundali?.response?.gender}lon={kundali?.response?.lon} setModal={setShowkundali} name={kundali.response?.name} dob={kundali?.response?.dob} pob={kundali?.response?.pob} tob={kundali?.response?.tob}/>
}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  header: {
    height: 45,
    backgroundColor: 'white',
    paddingHorizontal: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  connectionStatus: {
    color: 'white',
    textAlign: 'center',
    marginVertical: 10,
  },
  localStream: {
    height: 100,
    width: 100,
    position: 'absolute',
    top: 60,
    left: 0,
  },
  remoteStream: {
    width: width,
    height: height * 0.6,
    marginTop: height * 0.1,
    backgroundColor: 'black',
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 'auto',
  },
  startCallButton: {
    backgroundColor: 'green',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 5,
    marginHorizontal: 10,
    height:200,width:200,borderRadius:100,justifyContent:'center',alignItems:'center',position:'absolute',top:200,left:70
  },
  buttonText: {
    color: 'white',
  },
  endCallButton: {
    backgroundColor: 'red',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  speakerButton: {
    backgroundColor: 'green',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalText: {
    textAlign: 'center',
    marginBottom: 20,
    color:'black'
  },
  modalButton: {
    backgroundColor: theme.colors.Yellow,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
  },
});

export default VideoSocket;