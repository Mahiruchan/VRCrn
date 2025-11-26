/**
 * WebSocket 类型定义
 * 
 * 定义所有WebSocket相关的事件和消息类型
 */

import type {Friend} from './friend';

/**
 * WebSocket 关闭事件
 */
export interface WebSocketCloseEvent {
  code: number;
  reason: string;
  wasClean: boolean;
}

/**
 * WebSocket 错误事件
 */
export interface WebSocketErrorEvent {
  message: string;
  error?: Error;
}

/**
 * WebSocket 消息事件
 */
export interface WebSocketMessageEvent {
  data: string;
  type: string;
  origin?: string;
}

/**
 * WebSocket 消息类型
 */
export enum WebSocketMessageType {
  FRIEND_ONLINE = 'friend-online',
  FRIEND_OFFLINE = 'friend-offline',
  FRIEND_ACTIVE = 'friend-active',
  FRIEND_UPDATE = 'friend-update',
  FRIEND_LOCATION = 'friend-location',
  FRIEND_ADD = 'friend-add',
  FRIEND_DELETE = 'friend-delete',
  NOTIFICATION = 'notification',
  USER_UPDATE = 'user-update',
}

/**
 * 好友上线事件内容
 */
export interface FriendOnlineContent {
  userId: string;
  user: Friend;
  location: string;
  instance?: string;
  worldId?: string;
  world?: {
    id?: string;
    name?: string;
    authorName?: string;
    capacity?: number;
  };
  platform?: string;
  canRequestInvite?: boolean;
}

/**
 * 好友下线事件内容
 */
export interface FriendOfflineContent {
  userId: string;
  user?: Partial<Friend>;
}

/**
 * 好友活跃事件内容
 */
export interface FriendActiveContent {
  userId: string;
  user?: Partial<Friend>;
}

/**
 * 好友更新事件内容
 */
export interface FriendUpdateContent {
  userId: string;
  user: Partial<Friend> & {
    id: string;
    displayName?: string;
    bio?: string;
    bioLinks?: string[];
    status?: string;
    statusDescription?: string;
    currentAvatarImageUrl?: string;
    currentAvatarThumbnailImageUrl?: string;
    userIcon?: string;
    profilePicOverride?: string;
    tags?: string[];
  };
}

/**
 * 好友位置更新事件内容
 */
export interface FriendLocationContent {
  userId: string;
  user?: Partial<Friend>;
  location: string;
  instance?: string;
  worldId?: string;
  world?: {
    id?: string;
    name?: string;
  };
  travelingToLocation?: string;
  platform?: string;
  canRequestInvite?: boolean;
}

/**
 * 好友添加事件内容
 */
export interface FriendAddContent {
  userId: string;
  user: Friend;
}

/**
 * 好友删除事件内容
 */
export interface FriendDeleteContent {
  userId: string;
}

/**
 * 通知事件内容
 */
export interface NotificationContent {
  id: string;
  type: 'friendRequest' | 'invite' | 'requestInvite' | 'inviteResponse' | 'requestInviteResponse' | 'voiceInvite' | 'message';
  senderUserId: string;
  senderUsername: string;
  receiverUserId: string;
  message: string;
  details?: Record<string, unknown>;
  seen: boolean;
  created_at: string;
}

/**
 * WebSocket 消息内容联合类型
 */
export type WebSocketContent =
  | FriendOnlineContent
  | FriendOfflineContent
  | FriendActiveContent
  | FriendUpdateContent
  | FriendLocationContent
  | FriendAddContent
  | FriendDeleteContent
  | NotificationContent;

/**
 * WebSocket 消息结构
 */
export interface WebSocketMessage {
  type: string;
  content: WebSocketContent;
}
