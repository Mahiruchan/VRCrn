import {create} from 'zustand';

import type {Notification} from '@/api/notification';
import {acceptFriendRequest, deleteNotification, getNotifications, hideNotification, markNotificationAsRead} from '@/api/notification';
import i18n from '@/i18n';
import { logger } from '@/utils/logger';

const MODULE = 'NotificationStore';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;

  // Actions
  fetchNotifications: (params?: {
    type?: string;
    n?: number;
    offset?: number;
  }) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  accept: (notificationId: string) => Promise<void>;
  hide: (notificationId: string) => Promise<void>;
  remove: (notificationId: string) => Promise<void>;
  addNotification: (notification: Notification) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  ...initialState,

  fetchNotifications: async params => {
    set({loading: true, error: null});
    try {
      // 使用与VRCX相同的默认参数
      const defaultParams = {
        n: 50,
        offset: 0,
        sent: false,
        hidden: false,
        after: 'five_minutes_ago',
        ...params
      };
      
      logger.debug(MODULE, 'Fetching notifications', { params: defaultParams });
      
      const notifications = await getNotifications(defaultParams);
      const unreadCount = notifications.filter(n => !n.seen).length;
      
      logger.info(MODULE, 'Notifications fetched successfully', { 
        count: notifications.length, 
        unreadCount 
      });
      
      set({notifications, unreadCount, loading: false});
    } catch (error) {
      logger.error(MODULE, 'Failed to fetch notifications', { error });
      set({
        error: error instanceof Error ? error.message : i18n.t('errors.notification.fetch_failed'),
        loading: false,
      });
    }
  },

  markAsRead: async notificationId => {
    try {
      await markNotificationAsRead(notificationId);
      const {notifications} = get();
      const updatedNotifications = notifications.map(n =>
        n.id === notificationId ? {...n, seen: true} : n,
      );
      const unreadCount = updatedNotifications.filter(n => !n.seen).length;
      set({notifications: updatedNotifications, unreadCount});
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : i18n.t('errors.notification.mark_read_failed'),
      });
    }
  },

  accept: async notificationId => {
    try {
      await acceptFriendRequest(notificationId);
      const {notifications} = get();
      const updatedNotifications = notifications.filter(
        n => n.id !== notificationId,
      );
      set({notifications: updatedNotifications});
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : i18n.t('errors.notification.accept_failed'),
      });
    }
  },

  hide: async notificationId => {
    try {
      await hideNotification(notificationId);
      const {notifications} = get();
      const updatedNotifications = notifications.filter(
        n => n.id !== notificationId,
      );
      set({notifications: updatedNotifications});
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : i18n.t('errors.notification.hide_failed'),
      });
    }
  },

  remove: async notificationId => {
    try {
      await deleteNotification(notificationId);
      const {notifications} = get();
      const updatedNotifications = notifications.filter(
        n => n.id !== notificationId,
      );
      set({notifications: updatedNotifications});
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : i18n.t('errors.notification.delete_failed'),
      });
    }
  },

  addNotification: (notification: Notification) => {
    const {notifications} = get();
    // 避免重复添加
    if (!notifications.find(n => n.id === notification.id)) {
      set({
        notifications: [notification, ...notifications],
        unreadCount: get().unreadCount + (notification.seen ? 0 : 1),
      });
    }
  },

  clearError: () => set({error: null}),

  reset: () => set(initialState),
}));
