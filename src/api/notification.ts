import { api as apiClient } from '@/services/api';
import { logger } from '@/utils/logger';

const MODULE = 'NotificationAPI';

type NotificationResponse = Notification[];

export interface Notification {
  id: string;
  type: 'friendRequest' | 'invite' | 'requestInvite' | 'inviteResponse' | 'requestInviteResponse' | 'voiceInvite' | 'message';
  senderUserId: string;
  senderUsername: string;
  receiverUserId: string;
  message: string;
  details?: Record<string, any>;
  seen: boolean;
  created_at: string;
}

/**
 * 获取通知列表
 */
export const getNotifications = async (params?: {
  type?: string;
  n?: number;
  offset?: number;
  sent?: boolean;
  hidden?: boolean;
  after?: string;
}): Promise<Notification[]> => {
  logger.debug(MODULE, 'Fetching notifications', { params });
  
  try {
    const response = await apiClient.get<NotificationResponse>('auth/user/notifications', {
      params,
    });
    
    logger.info(MODULE, `Notifications fetched successfully`, { 
      status: response.status, 
      count: response.data.length 
    });
    
    return response.data;
  } catch (error) {
    logger.error(MODULE, 'Failed to fetch notifications', { error });
    throw error;
  }
};

/**
 * 标记通知为已读
 */
export const markNotificationAsRead = async (
  notificationId: string,
): Promise<void> => {
  await apiClient.put(`auth/user/notifications/${notificationId}/see`);
};

/**
 * 接受好友请求
 */
export const acceptFriendRequest = async (
  notificationId: string,
): Promise<void> => {
  await apiClient.put(`auth/user/notifications/${notificationId}/accept`);
};

/**
 * 隐藏通知
 */
export const hideNotification = async (notificationId: string): Promise<void> => {
  await apiClient.put(`auth/user/notifications/${notificationId}/hide`);
};

/**
 * 删除通知
 */
export const deleteNotification = async (
  notificationId: string,
): Promise<void> => {
  await apiClient.delete(`auth/user/notifications/${notificationId}`);
};

/**
 * 清空所有通知
 */
export const clearAllNotifications = async (): Promise<void> => {
  await apiClient.delete('auth/user/notifications/clear');
};
