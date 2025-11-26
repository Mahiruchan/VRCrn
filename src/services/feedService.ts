import type {Friend} from '@/types/friend';

export type FeedType = 
  | 'GPS'           // 位置变化
  | 'Online'        // 上线
  | 'Offline'       // 下线
  | 'Status'        // 状态变化
  | 'Avatar'        // 头像变化
  | 'Bio'           // Bio 变化
  | 'FriendRequest' // 好友请求
  | 'Invite';       // 邀请

export interface FeedEntry {
  id: string;
  type: FeedType;
  userId: string;
  displayName: string;
  userIcon?: string;
  created_at: string;
  
  // GPS 相关
  location?: string;
  previousLocation?: string;
  worldId?: string;
  worldName?: string;
  instanceId?: string;
  groupName?: string;
  
  // Status 相关
  status?: string;
  statusDescription?: string;
  previousStatus?: string;
  previousStatusDescription?: string;
  
  // Avatar 相关
  currentAvatarImageUrl?: string;
  currentAvatarThumbnailImageUrl?: string;
  previousCurrentAvatarImageUrl?: string;
  previousCurrentAvatarThumbnailImageUrl?: string;
  avatarName?: string;
  previousAvatarName?: string;
  ownerId?: string;
  previousOwnerId?: string;
  
  // Bio 相关
  bio?: string;
  previousBio?: string;
  
  // 其他
  isFavorite?: boolean;
  isFriend?: boolean;
}

/**
 * 本地 Feed 数据库：当前实现使用内存存储以简化演示；生产环境建议采用 MMKV/SQLite/AsyncStorage 等持久化方案，以支持离线与历史查询
 */
class FeedDatabase {
  private feeds: FeedEntry[] = [];
  private maxSize = 1000; // 最大存储条数

  addFeed(feed: FeedEntry) {
    this.feeds.unshift(feed);
    if (this.feeds.length > this.maxSize) {
      this.feeds = this.feeds.slice(0, this.maxSize);
    }
  }

  addMultipleFeeds(feeds: FeedEntry[]) {
    feeds.forEach(feed => this.addFeed(feed));
  }

  getFeeds(params: {
    search?: string;
    types?: FeedType[];
    favoritesOnly?: boolean;
    favoritesList?: string[];
    limit?: number;
  }): FeedEntry[] {
    let results = [...this.feeds];

    // 过滤类型
    if (params.types && params.types.length > 0) {
      results = results.filter(feed => params.types!.includes(feed.type));
    }

    // 收藏好友过滤
    if (params.favoritesOnly && params.favoritesList) {
      results = results.filter(feed => params.favoritesList!.includes(feed.userId));
    }

    // 搜索过滤
    if (params.search) {
      const searchUpper = params.search.toUpperCase();
      results = results.filter(feed => {
        if (feed.displayName?.toUpperCase().includes(searchUpper)) return true;
        if (feed.worldName?.toUpperCase().includes(searchUpper)) return true;
        if (feed.status?.toUpperCase().includes(searchUpper)) return true;
        if (feed.statusDescription?.toUpperCase().includes(searchUpper)) return true;
        if (feed.avatarName?.toUpperCase().includes(searchUpper)) return true;
        if (feed.bio?.toUpperCase().includes(searchUpper)) return true;
        if (feed.location?.toUpperCase().includes(searchUpper)) return true;
        return false;
      });
    }

    // 限制数量
    if (params.limit) {
      results = results.slice(0, params.limit);
    }

    return results;
  }

  clear() {
    this.feeds = [];
  }

  getCount(): number {
    return this.feeds.length;
  }
}

export const feedDatabase = new FeedDatabase();

/**
 * Feed 生成器 - 根据好友状态变化生成 Feed
 */
export class FeedGenerator {
  private previousStates: Map<string, Partial<Friend>> = new Map();

  /**
   * 处理好友状态更新，生成相应的 Feed
   */
  processFriendUpdate(friend: Friend): FeedEntry[] {
    const feeds: FeedEntry[] = [];
    const previousState = this.previousStates.get(friend.id);
    
    if (!previousState) {
      // 第一次见到这个好友，记录状态
      this.previousStates.set(friend.id, this.cloneState(friend));
      return feeds;
    }

    const baseInfo = {
      userId: friend.id,
      displayName: friend.displayName,
      userIcon: friend.userIcon,
      isFavorite: friend.isFavorite,
      isFriend: true,
      created_at: new Date().toISOString(),
    };

    // 检测位置变化 (GPS)
    if (friend.location !== previousState.location && friend.location !== 'offline') {
      feeds.push({
        ...baseInfo,
        id: `${friend.id}_gps_${Date.now()}`,
        type: 'GPS',
        location: friend.location,
        previousLocation: previousState.location,
      });
    }

    // 检测上线
    if (previousState.location === 'offline' && friend.location !== 'offline') {
      feeds.push({
        ...baseInfo,
        id: `${friend.id}_online_${Date.now()}`,
        type: 'Online',
        location: friend.location,
      });
    }

    // 检测下线
    if (friend.location === 'offline' && previousState.location !== 'offline') {
      feeds.push({
        ...baseInfo,
        id: `${friend.id}_offline_${Date.now()}`,
        type: 'Offline',
        location: previousState.location,
      });
    }

    // 检测状态变化
    if (
      friend.status !== previousState.status ||
      friend.statusDescription !== previousState.statusDescription
    ) {
      feeds.push({
        ...baseInfo,
        id: `${friend.id}_status_${Date.now()}`,
        type: 'Status',
        status: friend.status,
        statusDescription: friend.statusDescription,
        previousStatus: previousState.status,
        previousStatusDescription: previousState.statusDescription,
      });
    }

    // 检测头像变化
    if (friend.currentAvatarImageUrl !== previousState.currentAvatarImageUrl) {
      feeds.push({
        ...baseInfo,
        id: `${friend.id}_avatar_${Date.now()}`,
        type: 'Avatar',
        currentAvatarImageUrl: friend.currentAvatarImageUrl,
        currentAvatarThumbnailImageUrl: friend.currentAvatarThumbnailImageUrl,
        previousCurrentAvatarImageUrl: previousState.currentAvatarImageUrl,
        previousCurrentAvatarThumbnailImageUrl: previousState.currentAvatarThumbnailImageUrl,
      });
    }

    // 检测 Bio 变化
    if (friend.bio !== previousState.bio) {
      feeds.push({
        ...baseInfo,
        id: `${friend.id}_bio_${Date.now()}`,
        type: 'Bio',
        bio: friend.bio,
        previousBio: previousState.bio,
      });
    }

    // 更新状态
    this.previousStates.set(friend.id, this.cloneState(friend));

    return feeds;
  }

  private cloneState(friend: Friend): Partial<Friend> {
    return {
      location: friend.location,
      status: friend.status,
      statusDescription: friend.statusDescription,
      currentAvatarImageUrl: friend.currentAvatarImageUrl,
      currentAvatarThumbnailImageUrl: friend.currentAvatarThumbnailImageUrl,
      bio: friend.bio,
    };
  }

  clear() {
    this.previousStates.clear();
  }
}

export const feedGenerator = new FeedGenerator();
