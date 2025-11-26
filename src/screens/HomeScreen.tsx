import React, {useEffect} from 'react';
import {useTranslation} from 'react-i18next';

import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {ActivityIndicator,Button, Card, Divider, List, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {useNavigation} from '@react-navigation/native';

import ProfileImage, {extractProfileImageProps} from '@/components/ProfileImage';
import {useAppTheme} from '@/hooks/useAppTheme';
import {useAuthStore} from '@/store/auth';
import {useNotificationStore} from '@/store/notification';
import type {HomeScreenNavigationProp} from '@/types/navigation';

export default function HomeScreen() {
  const {t} = useTranslation();
  const {theme: appTheme} = useAppTheme();
  const {user} = useAuthStore();
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const {notifications, loading, fetchNotifications} = useNotificationStore();

  useEffect(() => {
    // 获取最新的通知数据
    fetchNotifications({n: 5}); // 获取最新5条通知
  }, [fetchNotifications]);

  const quickActions = [
    {
      title: t('tabs.worlds'),
      icon: 'earth',
      onPress: () => navigation.navigate('Worlds'),
    },
    {
      title: t('osc_control.title'),
      icon: 'remote',
      onPress: () => navigation.navigate('OSCControl'),
    },
    {
      title: t('settings.title'),
      icon: 'cog',
      onPress: () => navigation.navigate('Settings'),
    },
    {
      title: t('osc_chat.title'),
      icon: 'message-text-outline',
      onPress: () => navigation.navigate('OSCChat'),
    },
  ];

  // 状态颜色与图标
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return appTheme.colors.statusIndicator.active;
      case 'join me':
        return appTheme.colors.statusIndicator.joinMe;
      case 'ask me':
        return appTheme.colors.statusIndicator.askMe;
      case 'busy':
        return appTheme.colors.statusIndicator.busy;
      default:
        return appTheme.colors.statusIndicator.offline;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return 'radiobox-marked';
      case 'join me':
        return 'account-multiple-plus';
      case 'ask me':
        return 'help-circle-outline';
      case 'busy':
        return 'minus-circle';
      default:
        return 'radiobox-blank';
    }
  };

  return (
    <ScrollView style={[styles.container, {backgroundColor: appTheme.colors.background}]} contentContainerStyle={styles.content}>
      {/* 用户信息卡片 */}
      <Pressable onPress={() => user?.id && navigation.navigate('MyProfile')}>
        <Card style={styles.userCard}>
          <Card.Content style={styles.userContent}>
            <ProfileImage
              size={80}
              {...(user ? extractProfileImageProps(user) : {})}
              style={styles.userAvatar}
              priority="high"
            />
            <View style={styles.userInfo}>
              <Text variant="headlineSmall" style={styles.userName}>
                {user?.displayName || t('common.guest')}
              </Text>
              <Text variant="bodyMedium" style={[styles.userStatus, {color: appTheme.colors.text.secondary}]}>
                {user?.bio || user?.statusDescription || t('home.welcome_message')}
              </Text>
              <View style={styles.statusContainer}>
                <Icon
                  name={getStatusIcon(user?.status || '')}
                  size={16}
                  color={getStatusColor(user?.status || '')}
                />
                <Text
                  style={[
                    styles.statusText,
                    {color: getStatusColor(user?.status || '')},
                  ]}>
                  {' '}
                  {user?.status || t('common.unknown')}{' '}
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>
      </Pressable>

      {/* 快捷操作 */}
      <Card style={styles.actionsCard}>
        <Card.Title
          title={t('home.quick_actions')}
          left={LeftViewDashboard}
        />
        <Card.Content>
          <View style={styles.actionsGrid}>
            {quickActions.map((action, index) => (
              <Button
                key={index}
                mode="outlined"
                style={styles.actionButton}
                contentStyle={styles.actionButtonContent}
                onPress={action.onPress}
                icon={action.icon}>
                {action.title}
              </Button>
            ))}
          </View>
        </Card.Content>
      </Card>



      {/* 通知 */}
      <Card style={styles.activityCard}>
        <Card.Title
          title={t('home.notifications')}
          left={LeftBell}
          right={() => (
            <Button
              mode="text"
              onPress={() => navigation.navigate('Notifications')}
              compact>
              {t('common.view_all')}
            </Button>
          )}
        />
        <Card.Content>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" />
              <Text style={[styles.loadingText, {color: appTheme.colors.text.secondary}]}>{t('common.loading')}</Text>
            </View>
          ) : notifications.length > 0 ? (
            <View>
              {notifications.slice(0, 3).map((notification, index) => (
                <View key={notification.id}>
                  <List.Item
                    title={notification.senderUsername}
                    description={notification.message}
                    left={() => (
                      <List.Icon 
                        icon={
                          notification.type === 'friendRequest' ? 'account-plus' :
                          notification.type === 'invite' ? 'map-marker' :
                          notification.type === 'message' ? 'message' :
                          'bell'
                        } 
                      />
                    )}
                    right={() => !notification.seen && (
                      <View style={[styles.unreadDot, {backgroundColor: appTheme.colors.notification}]} />
                    )}
                    onPress={() => navigation.navigate('Notifications')}
                  />
                  {index < Math.min(notifications.length, 3) - 1 && <Divider />}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyActivity}>
              <Icon name="bell-outline" size={48} color={appTheme.colors.neutral} />
              <Text style={[styles.emptyText, {color: appTheme.colors.text.secondary}]}>{t('home.no_notifications')}</Text>
            </View>
          )}
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  userCard: {
    marginBottom: 16,
    elevation: 2,
  },
  userContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userStatus: {
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    marginLeft: 4,
    fontWeight: '500',
  },
  actionsCard: {
    marginBottom: 16,
    elevation: 2,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    marginBottom: 8,
  },
  actionButtonContent: {
    height: 48,
  },
  statsCard: {
    marginBottom: 16,
    elevation: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  activityCard: {
    marginBottom: 16,
    elevation: 2,
  },
  emptyActivity: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    alignSelf: 'center',
  },
});

const LeftViewDashboard = (props: any) => <Icon {...props} name="view-dashboard" size={24} />;
const LeftBell = (props: any) => <Icon {...props} name="bell" size={24} />;
