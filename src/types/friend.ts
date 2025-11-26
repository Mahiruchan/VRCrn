/**
 * 好友相关类型定义
 */

/**
 * 好友状态
 */
export enum FriendStatus {
  ONLINE = 'online',
  ACTIVE = 'active',
  OFFLINE = 'offline',
  BUSY = 'busy',
}

/**
 * 好友位置类型
 */
export enum LocationType {
  PUBLIC = 'public',
  FRIENDS_PLUS = 'friends+',
  FRIENDS = 'friends',
  INVITE_PLUS = 'invite+',
  INVITE = 'invite',
  PRIVATE = 'private',
  OFFLINE = 'offline',
}

/**
 * 好友接口
 */
export interface Friend {
  id: string;
  displayName: string;
  username?: string;
  bio?: string;
  bioLinks?: string[];
  profilePicOverride?: string;
  thumbnailImageUrl?: string;
  imageUrl?: string;
  userIcon?: string;
  status: FriendStatus | string;
  statusDescription?: string;
  location?: string;
  worldId?: string;
  instanceId?: string;
  instanceType?: string;
  platform?: string;
  tags?: string[];
  isFavorite?: boolean;
  friendKey?: string;
  currentAvatarImageUrl?: string;
  currentAvatarThumbnailImageUrl?: string;
  last_login?: string;
  last_platform?: string;
  allowAvatarCopying?: boolean;
  state?: string;
  note?: string;
}

/**
 * 好友过滤类型
 */
export type FriendFilter = 'all' | 'online' | 'offline';

/**
 * 好友排序字段
 */
export enum FriendSortField {
  NAME = 'name',
  STATUS = 'status',
  LAST_LOGIN = 'lastLogin',
  LOCATION = 'location',
}

/**
 * 解析后的位置信息
 */
export interface ParsedLocation {
  worldId: string;
  instanceId: string;
  instanceType: LocationType;
  region?: string;
  nonce?: string;
  ownerId?: string;
}
