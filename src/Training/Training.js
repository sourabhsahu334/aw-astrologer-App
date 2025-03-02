import {StyleSheet, Text, View} from 'react-native';
import React from 'react';
import Nodatafound from '../component/Nodatafound';
import Backheader from '../Backheader';

const Traning = ({navigation}) => {
  return (
    <View style={{flex: 1}}>
      <Backheader/>
      <Nodatafound />
    </View>
  );
};

export default Traning;

const styles = StyleSheet.create({});
