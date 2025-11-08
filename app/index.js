import React from 'react';
import { View, StatusBar } from 'react-native';
import GameScreen from '../src/screens/GameScreen';

export default function App() {
  return (
    <View style={{ flex: 1 }}>
      <StatusBar hidden />
      <GameScreen />
    </View>
  );
}
