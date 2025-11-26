import React, {useCallback, useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {RefreshControl, StyleSheet, View} from 'react-native';
import {ActivityIndicator, Badge, Button, Card, IconButton, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {FlashList} from '@shopify/flash-list';
import {format} from 'date-fns';
import {zhCN, enUS} from 'date-fns/locale';

import type {Notification} from '@/api/notification';
import {useAppTheme} from '@/hooks/useAppTheme';
import {useLanguageStore} from '@/store/language';
import {useNotificationStore} from '@/store/notification';

export default function NotificationsScreen() {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {language} = useLanguageStore();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    markAsRead,
    accept,
    hide,
  } = useNotificationStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchNotifications({n: 50, offset: 0});
  }, [fetchNotifications]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchNotifications({n: 50, offset: 0});
    } finally {
      setRefreshing(false);
    }
  }, [fetchNotifications]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'friendRequest':
        return 'person-add';
      case 'invite':
        return 'mail';
      case 'requestInvite':
        return 'mail-outline';
      case 'voiceInvite':
        return 'phone';
      default:
        return 'notifications';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'friendRequest':
        return theme.colors.success;
      case 'invite':
        return theme.colors.info;
      case 'requestInvite':
        return theme.colors.warning;
      default:
        return theme.colors.neutral;
    }
  };

  const handleNotificationPress = async (notification: Notification) => {
    if (!notification.seen) {
      await markAsRead(notification.id);
    }
  };

  const renderNotificationItem = ({item}: {item: Notification}) => {
    return (
      <Card
        style={[
          styles.notificationCard,
          {backgroundColor: theme.colors.surface},
          !item.seen && [styles.unreadNotification, {borderLeftColor: theme.colors.primary}],
        ]}
        onPress={() => handleNotificationPress(item)}>
        <Card.Content style={styles.notificationContent}>
          <View style={styles.iconContainer}>
            <Icon
              name={getNotificationIcon(item.type)}
              size={32}
              color={getNotificationColor(item.type)}
            />
            {!item.seen && <Badge style={[styles.badge, {backgroundColor: theme.colors.error}]} size={8} />}
          </View>
          <View style={styles.notificationDetails}>
            <Text variant="titleMedium" style={styles.senderName}>
              {item.senderUsername}
            </Text>
            <Text variant="bodyMedium" style={[styles.message, {color: theme.colors.text.secondary}]}>
              {item.message}
            </Text>
            <Text variant="bodySmall" style={[styles.time, {color: theme.colors.text.disabled}]}>
              {format(new Date(item.created_at), 'PPp', {locale: language === 'zh-CN' ? zhCN : enUS})}
            </Text>
          </View>
          <View style={styles.actions}>
            {item.type === 'friendRequest' && !item.seen && (
              <IconButton
                icon="check"
                size={20}
                iconColor={theme.colors.success}
                onPress={() => accept(item.id)}
              />
            )}
            <IconButton
              icon="close"
              size={20}
              iconColor={theme.colors.error}
              onPress={() => hide(item.id)}
            />
          </View>
        </Card.Content>
      </Card>
    );
  };

  if (loading && !refreshing && notifications.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
        <Text style={[styles.loadingText, {color: theme.colors.text.secondary}]}>{t('notifications.loading')}</Text>
      </View>
    );
  }

  if (error && notifications.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Icon name="alert-circle-outline" size={48} color={theme.colors.error} />
        <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
        <Button mode="contained" onPress={() => fetchNotifications()}>
          {t('common.retry')}
        </Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {unreadCount > 0 && (
        <View style={[styles.header, {backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider}]}>
          <Text variant="titleMedium">{t('notifications.unread_count', {count: unreadCount})}</Text>
        </View>
      )}
      <FlashList
        data={notifications}
        renderItem={renderNotificationItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="bell-outline" size={64} color={theme.colors.neutral} />
            <Text style={[styles.emptyText, {color: theme.colors.text.secondary}]}>{t('notifications.no_notifications')}</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorText: {
    marginTop: 16,
    marginBottom: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  notificationCard: {
    marginBottom: 12,
    elevation: 1,
  },
  unreadNotification: {
    borderLeftWidth: 4,
    elevation: 2,
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  iconContainer: {
    position: 'relative',
    marginRight: 12,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  notificationDetails: {
    flex: 1,
  },
  senderName: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  message: {
    marginBottom: 4,
  },
  time: {
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
});
