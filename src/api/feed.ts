import {logger} from '@/utils/logger';

const MODULE = 'FeedAPI';

export type FeedType =
  | 'GPS'
  | 'Online'
  | 'Offline'
  | 'Status'
  | 'Avatar'
  | 'Bio'
  | 'Friend'
  | 'Unfriend'
  | 'TrustLevel';

export interface FeedItem {
  id: string;
  created_at: string;
  userId: string;
  displayName: string;
  type: FeedType;
  isFriend?: boolean;
  isFavorite?: boolean;

  // 用户头像相关
  profilePicOverride?: string;
  userIcon?: string;

  // GPS 相关
  location?: string;
  worldName?: string;
  worldId?: string;
  instanceId?: string;
  previousLocation?: string;
  time?: number;
  groupName?: string;
  instanceDisplayName?: string;
  isTraveling?: boolean;

  // Status 相关
  status?: string;
  statusDescription?: string;
  previousStatus?: string;
  previousStatusDescription?: string;

  // Avatar 相关
  currentAvatarImageUrl?: string;
  currentAvatarThumbnailImageUrl?: string;
  avatarName?: string;
  ownerId?: string;
  previousCurrentAvatarImageUrl?: string;
  previousCurrentAvatarThumbnailImageUrl?: string;
  previousAvatarName?: string;
  previousOwnerId?: string;
  currentAvatarTags?: string[];
  previousCurrentAvatarTags?: string[];

  // Bio 相关
  bio?: string;
  previousBio?: string;

  // Trust Level 相关
  trustLevel?: string;
  previousTrustLevel?: string;
}

/**
 * 获取好友动态列表（从本地缓存或API）
 * 注意：VRChat API 本身不直接提供 Feed 功能
 * 这需要通过 WebSocket 监听好友状态变化来实现
 */
export const getFeedItems = async (_params?: {
  type?: FeedType[];
  favoritesOnly?: boolean;
  limit?: number;
  offset?: number;
}): Promise<FeedItem[]> => {
  // 数据源策略：当前方法返回空数组；实际项目应接入本地持久化层（如 MMKV/SQLite）与 WebSocket 聚合的事件流保持一致，以支持离线与历史查询
  return [];
};

/**
 * 添加 Feed 项到本地缓存
 */
export const addFeedItem = async (item: FeedItem): Promise<void> => {
  // 写入策略：生产环境应将新项写入本地数据库（SQLite/MMKV 等），并触发状态存储或通知链路，以保证 UI 与数据的一致性
  logger.debug(MODULE, 'Add feed item', {type: item.type});
};

/**
 * 清除旧的 Feed 数据
 */
export const clearOldFeedItems = async (
  daysToKeep: number = 7,
): Promise<void> => {
  // 清理策略：根据保留天数从本地数据库删除历史数据；当前为占位实现，将来可加入归档与压缩机制
  logger.debug(MODULE, 'Clear old feed items', {daysToKeep});
};

/**
 * 生成 GPS Feed 项
 */
export const createGPSFeed = (data: {
  userId: string;
  displayName: string;
  location: string;
  worldName?: string;
  previousLocation?: string;
  profilePicOverride?: string;
  currentAvatarThumbnailImageUrl?: string;
  currentAvatarImageUrl?: string;
  userIcon?: string;
  isFriend?: boolean;
  isFavorite?: boolean;
  groupName?: string;
}): FeedItem => {
  return {
    id: `gps_${Date.now()}_${Math.random()}`,
    created_at: new Date().toISOString(),
    type: 'GPS',
    ...data,
  };
};

/**
 * 生成状态变化 Feed 项
 */
export const createStatusFeed = (data: {
  userId: string;
  displayName: string;
  status: string;
  statusDescription?: string;
  previousStatus?: string;
  previousStatusDescription?: string;
  profilePicOverride?: string;
  currentAvatarThumbnailImageUrl?: string;
  currentAvatarImageUrl?: string;
  userIcon?: string;
  isFriend?: boolean;
  isFavorite?: boolean;
}): FeedItem => {
  return {
    id: `status_${Date.now()}_${Math.random()}`,
    created_at: new Date().toISOString(),
    type: 'Status',
    ...data,
  };
};

/**
 * 生成在线状态 Feed 项
 */
export const createOnlineFeed = (data: {
  userId: string;
  displayName: string;
  location?: string;
  worldName?: string;
  profilePicOverride?: string;
  currentAvatarThumbnailImageUrl?: string;
  currentAvatarImageUrl?: string;
  userIcon?: string;
  isFriend?: boolean;
  isFavorite?: boolean;
}): FeedItem => {
  return {
    id: `online_${Date.now()}_${Math.random()}`,
    created_at: new Date().toISOString(),
    type: 'Online',
    ...data,
  };
};

/**
 * 生成离线状态 Feed 项
 */
export const createOfflineFeed = (data: {
  userId: string;
  displayName: string;
  location?: string;
  worldName?: string;
  time?: number;
  profilePicOverride?: string;
  currentAvatarThumbnailImageUrl?: string;
  currentAvatarImageUrl?: string;
  userIcon?: string;
  isFriend?: boolean;
  isFavorite?: boolean;
}): FeedItem => {
  return {
    id: `offline_${Date.now()}_${Math.random()}`,
    created_at: new Date().toISOString(),
    type: 'Offline',
    ...data,
  };
};

/**
 * 生成头像变化 Feed 项
 */
export const createAvatarFeed = (data: {
  userId: string;
  displayName: string;
  currentAvatarImageUrl: string;
  currentAvatarThumbnailImageUrl: string;
  avatarName?: string;
  previousCurrentAvatarImageUrl?: string;
  previousCurrentAvatarThumbnailImageUrl?: string;
  previousAvatarName?: string;
  profilePicOverride?: string;
  userIcon?: string;
  isFriend?: boolean;
  isFavorite?: boolean;
}): FeedItem => {
  return {
    id: `avatar_${Date.now()}_${Math.random()}`,
    created_at: new Date().toISOString(),
    type: 'Avatar',
    ...data,
  };
};

/**
 * 生成个人简介变化 Feed 项
 */
export const createBioFeed = (data: {
  userId: string;
  displayName: string;
  bio: string;
  previousBio?: string;
  profilePicOverride?: string;
  currentAvatarThumbnailImageUrl?: string;
  currentAvatarImageUrl?: string;
  userIcon?: string;
  isFriend?: boolean;
  isFavorite?: boolean;
}): FeedItem => {
  return {
    id: `bio_${Date.now()}_${Math.random()}`,
    created_at: new Date().toISOString(),
    type: 'Bio',
    ...data,
  };
};

/**
 * 生成好友添加 Feed 项
 */
export const createFriendFeed = (data: {
  userId: string;
  displayName: string;
  profilePicOverride?: string;
  currentAvatarThumbnailImageUrl?: string;
  currentAvatarImageUrl?: string;
  userIcon?: string;
  isFriend?: boolean;
  isFavorite?: boolean;
}): FeedItem => {
  return {
    id: `friend_${Date.now()}_${Math.random()}`,
    created_at: new Date().toISOString(),
    type: 'Friend',
    ...data,
  };
};

/**
 * 生成取消好友 Feed 项
 */
export const createUnfriendFeed = (data: {
  userId: string;
  displayName: string;
  currentAvatarThumbnailImageUrl?: string;
  isFriend?: boolean;
  isFavorite?: boolean;
}): FeedItem => {
  return {
    id: `unfriend_${Date.now()}_${Math.random()}`,
    created_at: new Date().toISOString(),
    type: 'Unfriend',
    ...data,
  };
};
