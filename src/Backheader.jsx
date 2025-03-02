import { View, Text, BackHandler, TouchableOpacity } from 'react-native';
import React, { useEffect } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { globalStyles } from './utils/GlobalStyles';
import { RenderIcon } from './component/RenderIcon';

const Backheader = ({ name }) => {
  const navigation = useNavigation();
  const route = useRoute(); // Get current route info

  useEffect(() => {
    const backAction = () => {
      navigation.navigate('Home'); // Replace 'Home' with your actual home screen name
      return true; // Prevent default back behavior
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, [navigation]);

  const currentScreenName = name || route.name; // Use current route name if 'name' is not provided

  return (
    <View style={{ height: 50, backgroundColor: 'white', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 }}>
      <TouchableOpacity onPress={() => {    
          navigation.navigate('Home'); // Replace 'Home' with your actual home screen name
      }}>
        <RenderIcon iconName={'arrow-back'} iconfrom={"Ionicons"} iconColor={"black"} iconSize={25} />
      </TouchableOpacity>
      <Text style={[globalStyles.text, { marginLeft: 10 }]}>
        {currentScreenName}
      </Text>
    </View>
  );
};

export default Backheader;
