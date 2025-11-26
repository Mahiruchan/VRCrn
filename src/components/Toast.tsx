import React, {useEffect, useRef} from 'react';

import {Animated, Pressable, StyleSheet, View} from 'react-native';
import {PanGestureHandler, type PanGestureHandlerGestureEvent, State} from 'react-native-gesture-handler';
import {Portal, Snackbar, Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {ANIMATION_DURATION} from '@/constants/ui';
import {useAppTheme} from '@/hooks/useAppTheme';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
  action?: {
    label: string;
    onPress: () => void;
  };
}

interface ToastProps {
  message: ToastMessage | null;
  onDismiss: () => void;
}

const TOP_OFFSET = 72; // 让位置靠下一点，避免与页面顶部栏重叠

export default function Toast({message, onDismiss}: ToastProps) {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (message && message.duration !== 0) {
      const timer = setTimeout(() => {
        onDismiss();
      }, message.duration || 4000);
      return () => clearTimeout(timer);
    }
  }, [message, onDismiss]);

  if (!message) return null;

  const getBackgroundColor = (type: ToastMessage['type']) => {
    switch (type) {
      case 'success':
        return theme.colors.success;
      case 'error':
        return theme.colors.error;
      case 'warning':
        return theme.colors.warning;
      case 'info':
        return theme.colors.info;
      default:
        return theme.colors.surfaceVariant;
    }
  };

  const getIcon = (type: ToastMessage['type']) => {
    switch (type) {
      case 'success':
        return 'check-circle';
      case 'error':
        return 'alert-circle';
      case 'warning':
        return 'alert';
      case 'info':
        return 'information';
      default:
        return 'bell';
    }
  };

  const onPanGestureEvent = Animated.event(
    [{nativeEvent: {translationY: translateY}}],
    {useNativeDriver: true},
  );

  const handleGestureStateChange = (e: PanGestureHandlerGestureEvent) => {
    if (
      e.nativeEvent.state === State.END ||
      e.nativeEvent.state === State.CANCELLED
    ) {
      const {translationY: ty} = e.nativeEvent;
      if (ty < -30) {
        // 上划关闭
        Animated.timing(translateY, {
          toValue: -200,
          duration: ANIMATION_DURATION.TOAST_DISMISS,
          useNativeDriver: true,
        }).start(() => {
          translateY.setValue(0);
          onDismiss();
        });
      } else {
        // 回弹
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      }
    }
  };

  const textColor = theme.colors.surface;

  return (
    <Portal>
      <PanGestureHandler
        onGestureEvent={onPanGestureEvent}
        onHandlerStateChange={handleGestureStateChange}>
        <Animated.View
          style={[
            styles.wrapper,
            {top: insets.top + TOP_OFFSET},
            {transform: [{translateY}]},
          ]}>
          <Snackbar
            visible={true}
            onDismiss={onDismiss}
            duration={message.duration || 4000}
            style={[
              styles.snackbar,
              {backgroundColor: getBackgroundColor(message.type)},
            ]}
            action={
              message.action
                ? {
                    label: message.action.label,
                    onPress: message.action.onPress,
                    textColor,
                  }
                : undefined
            }>
            <View style={styles.content}>
              <Icon
                name={getIcon(message.type)}
                size={20}
                color={textColor}
                style={styles.icon}
              />
              <Text style={[styles.message, {color: textColor}]}>{message.message}</Text>
              <Pressable
                onPress={onDismiss}
                style={styles.closeBtn}
                hitSlop={8}>
                <Icon name="close" size={18} color={textColor} />
              </Pressable>
            </View>
          </Snackbar>
        </Animated.View>
      </PanGestureHandler>
    </Portal>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    // 通过 Portal 顶层显示，不遮挡底部
  },
  snackbar: {
    marginHorizontal: 12,
    borderRadius: 10,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 8,
  },
  message: {
    flex: 1,
  },
  closeBtn: {
    marginLeft: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
});
