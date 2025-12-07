/**
 * 通知相关的 API 接口
 */

export interface Notification {
  id: string;
  type: string;
  title?: string;
  body?: string;
  senderId?: string;
  senderName?: string;
  senderUsername?: string;
  worldId?: string;
  worldName?: string;
  isRead?: boolean;
  isMuted?: boolean;
  seen?: boolean;
  message?: string;
  created_at?: any;
  createdAt?: any;
  updated_at?: any;
  updatedAt?: any;
}

export interface NotificationContent {
  id: string;
  type: string;
  title?: string;
  body?: string;
  senderId?: string;
  senderName?: string;
  worldId?: string;
  worldName?: string;
  isRead?: boolean;
  isMuted?: boolean;
  seen?: boolean;
  createdAt?: any;
  created_at?: any;
  updatedAt?: any;
  updated_at?: any;
}

// 示例函数：获取通知列表
export async function getNotifications(_params: any = {}): Promise<Notification[]> {
  // 这里应该是实际的 API 调用
  // 现在返回模拟数据
  return [];
}

// 示例函数：标记通知为已读
export async function markNotificationAsRead(_notificationId: string): Promise<void> {
  // 空实现
}

// 示例函数：标记所有通知为已读
export async function markAllNotificationsAsRead(): Promise<void> {
  // 空实现
}

// 示例函数：删除通知
export async function deleteNotification(_notificationId: string): Promise<void> {
  // 空实现
}

// 示例函数：接受好友请求
export async function acceptFriendRequest(_notificationId: string): Promise<void> {
  // 空实现
}

// 示例函数：隐藏通知
export async function hideNotification(_notificationId: string): Promise<void> {
  // 空实现
}

// 示例函数：处理通知
export function handleNotification(notification: NotificationContent): Notification {
  // 转换 NotificationContent 到 Notification
  return {
    ...notification,
  };
}
