/**
 * @format
 */

import React from 'react';
import {AppRegistry, StyleSheet} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import notifee, {EventType} from '@notifee/react-native';
import App from './App';
import {name as appName} from './app.json';

// 🔔 注册后台通知事件处理器（必须在应用注册之前）
notifee.onBackgroundEvent(async ({type, detail}) => {
  console.log('[Index] Background event:', type);

  if (type === EventType.DELIVERED) {
    console.log('[Index] ✅ Notification delivered in BACKGROUND');
  }

  if (type === EventType.PRESS) {
    console.log('[Index] 📱 Notification pressed in background');
    // 这里可以处理通知点击事件，比如导航到特定页面
  }
});

// 使用 GestureHandlerRootView 包裹应用以支持手势
const AppWithGestures = () => (
  <GestureHandlerRootView style={styles.root}>
    <App />
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({
  root: {flex: 1},
});

AppRegistry.registerComponent(appName, () => AppWithGestures);
