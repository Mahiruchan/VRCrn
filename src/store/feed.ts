import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';

import type {FeedItem, FeedType} from '@/api/feed';
import {addFeedItem} from '@/api/feed';
import i18n from '@/i18n';
import {notificationService} from '@/services/notificationService';
import {StorageManager} from '@/services/storage';
import {parseVRChatLocation} from '@/utils/location';
import {logger} from '@/utils/logger';

import {useFriendStore} from './friend';

const MODULE = 'FeedStore';

// ============================================================
// 派生状态类型定义
// ============================================================

/**
 * 用户实时状态（从事件聚合得出）
 */
export interface UserRealtimeState {
  // 基础信息（从 Friend 合并）
  id?: string;
  userId: string;
  displayName?: string;
  currentAvatarImageUrl?: string;
  currentAvatarThumbnailImageUrl?: string;
  userIcon?: string;
  isFavorite?: boolean;

  // 实时状态（从事件聚合）
  location?: string;
  worldId?: string;
  worldName?: string;
  instanceType?: string;
  status?: string;
  statusDescription?: string;
  bio?: string;
  isOnline: boolean;

  // 元数据
  lastLocationUpdate?: Date;
  lastStatusUpdate?: Date;
  lastAvatarUpdate?: Date;
  lastBioUpdate?: Date;
  lastSeen?: Date;
}

// ============================================================
// Store 定义
// ============================================================

/**
 * 解析 location 获取实例类型
 */
const parseInstanceType = (location?: string): string | undefined => {
  if (
    !location ||
    location === 'offline' ||
    location === 'private' ||
    location === 'traveling'
  ) {
    return undefined;
  }

  const parsed = parseVRChatLocation(location);
  if (!parsed?.instanceId) {
    return undefined;
  }

  const instancePart = parsed.instanceId;

  if (instancePart.includes('~private')) {
    return i18n.t('world.instance_type.private');
  } else if (instancePart.includes('~friends')) {
    return i18n.t('world.instance_type.friends_plus');
  } else if (instancePart.includes('~hidden')) {
    return i18n.t('world.instance_type.friends');
  } else if (instancePart.includes('~group')) {
    return i18n.t('world.instance_type.group');
  } else {
    return i18n.t('world.instance_type.public');
  }
};

// ============================================================
// Store 状态定义
// ============================================================

interface FeedState {
  // 事件存储（唯一真实数据源）
  items: FeedItem[];
  filteredItems: FeedItem[];

  // 派生状态（从事件计算）
  userStates: Map<string, UserRealtimeState>;

  // UI 状态
  filters: FeedType[];
  favoritesOnly: boolean; // 仅显示收藏好友的动态
  notificationsFavoritesOnly: boolean; // 通知仅推送收藏好友
  searchQuery: string;
  loading: boolean;
  error: string | null;
  notificationsEnabled: boolean;
  lastRefreshAt?: number; // 最近一次刷新时间戳（用于节流）

  // 事件相关 Actions
  fetchFeed: (params?: {limit?: number; offset?: number}) => Promise<void>;
  addFeed: (item: FeedItem) => void;
  notifyFeed: (item: FeedItem) => void;

  // 派生状态相关 Actions
  updateUserState: (userId: string) => void;
  getUserState: (userId: string) => UserRealtimeState | null;
  getAllFriendsStates: () => UserRealtimeState[];
  computeAllDerivedStates: () => void;

  // 过滤器 Actions
  setFilters: (filters: FeedType[]) => void;
  setFavoritesOnly: (favoritesOnly: boolean) => void;
  setNotificationsFavoritesOnly: (favoritesOnly: boolean) => void;
  setSearchQuery: (query: string) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  applyFilters: () => void;

  // 其他
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  items: [],
  filteredItems: [],
  userStates: new Map<string, UserRealtimeState>(),
  filters: [],
  favoritesOnly: false, // 仅显示收藏好友的动态
  notificationsFavoritesOnly: false, // 通知仅推送收藏好友
  searchQuery: '',
  loading: false,
  error: null,
  notificationsEnabled: true,
  lastRefreshAt: 0,
};

export const useFeedStore = create<FeedState>()(
  persist(
    (set, get) => ({
      ...initialState,

      fetchFeed: async _params => {
        // Feed 数据来自 WebSocket 实时推送和 persist 持久化
        // 不需要从 API 加载，直接使用已有数据
        const now = Date.now();
        const last = get().lastRefreshAt || 0;
        // 1 秒内的重复调用直接忽略，避免死循环触发
        if (now - last < 1000) {
          logger.debug(MODULE, 'Refresh skipped (too frequent)');
          return;
        }

        set({loading: true, error: null, lastRefreshAt: now});
        try {
          logger.info(MODULE, 'Refreshing feed', {
            currentItems: get().items.length,
          });
          // 仅重新应用过滤器
          get().applyFilters();
          set({loading: false});
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : i18n.t('feed.fetch_failed'),
            loading: false,
          });
        }
      },

      addFeed: item => {
        logger.info(MODULE, 'Adding feed item', {
          type: item.type,
          user: item.displayName,
        });
        const {items} = get();

        // 去重策略：插入前检查是否存在相同的 feedId 与时间戳的记录，避免重复项
        // 规则：相同用户 + 相同类型 + 5秒内的视为重复
        const now = new Date(item.created_at).getTime();
        const isDuplicate = items.some(existing => {
          const existingTime = new Date(existing.created_at).getTime();
          const timeDiff = Math.abs(now - existingTime);

          // 相同用户、相同类型、5秒内
          if (
            existing.userId === item.userId &&
            existing.type === item.type &&
            timeDiff < 5000
          ) {
            // 对于 GPS 类型，还要检查位置是否相同
            if (item.type === 'GPS') {
              return existing.location === item.location;
            }
            return true;
          }
          return false;
        });

        if (isDuplicate) {
          logger.debug(MODULE, 'Feed rejected: duplicate', {type: item.type});
          return;
        }

        // 取消过滤早退：所有事件均入库，过滤仅作用于显示层
        // if (filters.length > 0 && !filters.includes(item.type)) {
        //   console.log('[FeedStore] ⚠️ Feed rejected by type filter:', item.type);
        //   return;
        // }
        // if (favoritesOnly && !item.isFavorite) {
        //   console.log('[FeedStore] ⚠️ Feed rejected by favorites filter');
        //   return;
        // }

        // 添加到列表顶部
        const newItems = [item, ...items];

        // 提高最大内存保留数量 (保留最近 2000 条)
        if (newItems.length > 2000) {
          newItems.splice(2000);
        }

        set({items: newItems});
        logger.info(MODULE, 'Feed added', {totalItems: newItems.length});

        // 保存到本地
        addFeedItem(item);

        // 更新该用户的派生状态
        get().updateUserState(item.userId);

        // 重新应用过滤
        get().applyFilters();

        // 发送系统通知
        get().notifyFeed(item);
      },

      notifyFeed: async (item: FeedItem) => {
        const {notificationsEnabled, notificationsFavoritesOnly} = get();

        logger.debug(MODULE, 'notifyFeed called', {
          type: item.type,
          user: item.displayName,
        });
        logger.debug(MODULE, 'notificationsEnabled', {
          enabled: notificationsEnabled,
        });

        if (!notificationsEnabled) {
          logger.debug(MODULE, 'Notifications disabled');
          return;
        }

        // 仅推送收藏好友动态：当开关打开时，如果该事件用户不是收藏，则直接跳过
        if (notificationsFavoritesOnly) {
          const friendStore = useFriendStore.getState();
          const isFav =
            item.isFavorite ?? friendStore.getIsFavorite(item.userId);
          if (!isFav) {
            logger.debug(MODULE, 'Skipped notification (favorites only)', {
              user: item.displayName,
            });
            return;
          }
        }

        try {
          // 构建通知内容
          let title = '';
          let body = '';

          switch (item.type) {
            case 'GPS':
              title = i18n.t('errors.notification.feed.gps_update_title', {displayName: item.displayName});
              body = item.worldName || item.location || i18n.t('errors.notification.feed.gps_update_body');
              break;
            case 'Online':
              title = i18n.t('errors.notification.feed.online_title', {displayName: item.displayName});
              body = item.worldName ? i18n.t('errors.notification.feed.gps_update_body_with_world', {worldName: item.worldName}) : i18n.t('errors.notification.feed.online_body');
              break;
            case 'Offline':
              title = i18n.t('errors.notification.feed.offline_title', {displayName: item.displayName});
              body = i18n.t('errors.notification.feed.offline_body');
              break;
            case 'Status':
              title = i18n.t('errors.notification.feed.status_update_title', {displayName: item.displayName});
              body = item.statusDescription || i18n.t('errors.notification.feed.status_update_body');
              break;
            case 'Avatar':
              title = i18n.t('errors.notification.feed.avatar_update_title', {displayName: item.displayName});
              body = item.avatarName || i18n.t('errors.notification.feed.avatar_update_body');
              break;
            case 'Bio':
              title = i18n.t('errors.notification.feed.bio_update_title', {displayName: item.displayName});
              body = item.bio?.substring(0, 50) || i18n.t('errors.notification.feed.bio_update_body');
              break;
            case 'Friend':
              title = i18n.t('errors.notification.feed.new_friend');
              body = i18n.t('errors.notification.feed.new_friend_body', {displayName: item.displayName});
              break;
            case 'Unfriend':
              title = i18n.t('errors.notification.feed.unfriend');
              body = i18n.t('errors.notification.feed.unfriend_body', {displayName: item.displayName});
              break;
            default:
              logger.warn(MODULE, 'Unknown feed type', {type: item.type});
              return;
          }

          logger.info(MODULE, 'Showing notification', {title, body});

          // Call notification service
          await notificationService.showNotification(title, body);
        } catch (error) {
          logger.error(MODULE, 'Notification error', error);
        }
      },

      setNotificationsEnabled: (enabled: boolean) => {
        set({notificationsEnabled: enabled});
        notificationService.setEnabled(enabled);
      },

      setFilters: filters => {
        set({filters});
        get().applyFilters();
      },

      setFavoritesOnly: favoritesOnly => {
        set({favoritesOnly});
        get().applyFilters();
      },

      setNotificationsFavoritesOnly: favoritesOnly => {
        set({notificationsFavoritesOnly: favoritesOnly});
      },

      setSearchQuery: query => {
        set({searchQuery: query});
        get().applyFilters();
      },

      applyFilters: () => {
        const {items, filters, favoritesOnly, searchQuery} = get();
        let filtered = [...items];

        // 应用类型过滤
        if (filters.length > 0) {
          filtered = filtered.filter(item => filters.includes(item.type));
        }

        // 应用收藏好友过滤（动态：根据当前 FriendStore favorites 映射判断）
        if (favoritesOnly) {
          const friendStore = useFriendStore.getState();
          filtered = filtered.filter(item =>
            friendStore.getIsFavorite(item.userId),
          );
        }

        // 应用搜索过滤
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          filtered = filtered.filter(item => {
            return (
              item.displayName?.toLowerCase().includes(query) ||
              item.worldName?.toLowerCase().includes(query) ||
              item.statusDescription?.toLowerCase().includes(query) ||
              item.bio?.toLowerCase().includes(query) ||
              item.location?.toLowerCase().includes(query)
            );
          });
        }

        set({filteredItems: filtered});
      },

      clearError: () => set({error: null}),

      reset: () => set(initialState),

      // ============================================================
      // 派生状态计算方法
      // ============================================================

      /**
       * 更新单个用户的派生状态（从事件聚合）
       */
      updateUserState: (userId: string) => {
        const {items} = get();
        const userEvents = items.filter(e => e.userId === userId);

        if (userEvents.length === 0) {
          return;
        }

        // 获取各类型的最新事件
        const latestGPS = userEvents
          .filter(e => e.type === 'GPS')
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          )[0];

        const latestStatus = userEvents
          .filter(e => e.type === 'Status')
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          )[0];

        const latestAvatar = userEvents
          .filter(e => e.type === 'Avatar')
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          )[0];

        const latestBio = userEvents
          .filter(e => e.type === 'Bio')
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          )[0];

        const latestOnlineEvent = userEvents
          .filter(e => e.type === 'Online' || e.type === 'Offline')
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          )[0];

        // 从最新的事件中获取 displayName
        const displayName =
          latestGPS?.displayName ||
          latestStatus?.displayName ||
          latestAvatar?.displayName ||
          latestBio?.displayName ||
          latestOnlineEvent?.displayName;

        // 构建派生状态
        const derivedState: UserRealtimeState = {
          userId,
          displayName,
          location: latestGPS?.location,
          worldName: latestGPS?.worldName, // ✅ 来自 WebSocket
          worldId: latestGPS?.worldId,
          instanceType: parseInstanceType(latestGPS?.location),
          status: latestStatus?.status,
          statusDescription: latestStatus?.statusDescription,
          currentAvatarThumbnailImageUrl:
            latestAvatar?.currentAvatarThumbnailImageUrl,
          bio: latestBio?.bio,
          isOnline: latestOnlineEvent?.type === 'Online',
          lastLocationUpdate: latestGPS
            ? new Date(latestGPS.created_at)
            : undefined,
          lastStatusUpdate: latestStatus
            ? new Date(latestStatus.created_at)
            : undefined,
          lastAvatarUpdate: latestAvatar
            ? new Date(latestAvatar.created_at)
            : undefined,
          lastBioUpdate: latestBio ? new Date(latestBio.created_at) : undefined,
          lastSeen: latestOnlineEvent
            ? new Date(latestOnlineEvent.created_at)
            : undefined,
        };

        // 更新 Map
        set(state => {
          const newUserStates = new Map(state.userStates);
          newUserStates.set(userId, derivedState);
          return {userStates: newUserStates};
        });

        logger.debug(MODULE, 'Updated user state', {
          userId,
          displayName: derivedState.displayName,
          worldName: derivedState.worldName,
          instanceType: derivedState.instanceType,
          status: derivedState.status,
          isOnline: derivedState.isOnline,
        });
      },

      /**
       * 获取单个用户的当前状态
       */
      getUserState: (userId: string) => {
        return get().userStates.get(userId) || null;
      },

      /**
       * 获取所有好友的当前状态（合并基础信息和实时状态）
       * 策略：
       * 1. 初始状态来自 getFriends() API（全量、准确）
       * 2. WebSocket 事件提供增量更新
       * 3. 优先使用 WebSocket 更新，fallback 到 API 初始值
       */
      getAllFriendsStates: () => {
        const friendStore = useFriendStore.getState();
        const friends = friendStore.friends;

        return friends.map(friend => {
          const realtimeState = get().getUserState(friend.id);

          // 解析 API 的 location 获取实例类型
          const parseInstanceType = (location: string | undefined) => {
            if (!location || location === 'offline' || location === 'private') {
              return undefined;
            }
            const parsed = parseVRChatLocation(location);
            if (!parsed?.instanceId) return undefined;

            const instancePart = parsed.instanceId;
            if (instancePart.includes('~private')) return i18n.t('world.instance_type.private');
            if (instancePart.includes('~friends')) return i18n.t('world.instance_type.friends_plus');
            if (instancePart.includes('~hidden')) return i18n.t('world.instance_type.friends');
            if (instancePart.includes('~group')) return i18n.t('world.instance_type.group');
            return i18n.t('world.instance_type.public');
          };

          // 合并策略：
          // - 基础信息（displayName, bio, tags 等）来自 API
          // - 实时状态（location, status 等）优先使用 WebSocket 更新
          // - 如果没有 WebSocket 更新，使用 API 的初始值

          const merged: UserRealtimeState = {
            // 必需字段
            userId: friend.id,
            // 1. API 的完整数据作为基础（包含初始 location, status 等）
            ...friend,

            // 2. 如果有 WebSocket 更新，覆盖对应字段
            // Location 相关
            location: realtimeState?.location || friend.location,
            worldName: realtimeState?.worldName, // WebSocket 独有，API 没有此字段
            worldId: realtimeState?.worldId,
            instanceType:
              realtimeState?.instanceType || parseInstanceType(friend.location),

            // Status 相关
            status: realtimeState?.status || friend.status,
            statusDescription:
              realtimeState?.statusDescription || friend.statusDescription,

            // Avatar 相关
            currentAvatarThumbnailImageUrl:
              realtimeState?.currentAvatarThumbnailImageUrl ||
              friend.currentAvatarThumbnailImageUrl,

            // Online 状态
            isOnline:
              realtimeState?.isOnline !== undefined
                ? realtimeState.isOnline
                : friend.location !== 'offline' && friend.location !== '',

            // 时间戳（仅 WebSocket 提供）
            lastLocationUpdate: realtimeState?.lastLocationUpdate,
            lastStatusUpdate: realtimeState?.lastStatusUpdate,
            lastSeen: realtimeState?.lastSeen,
          };

          return merged;
        });
      },

      /**
       * 计算所有用户的派生状态（启动时调用）
       */
      computeAllDerivedStates: () => {
        const {items} = get();

        // 获取所有唯一的 userId
        const userIds = Array.from(new Set(items.map(item => item.userId)));

        logger.info(MODULE, 'Computing derived states', {
          userCount: userIds.length,
        });

        // 批量更新所有用户的状态
        userIds.forEach(userId => {
          get().updateUserState(userId);
        });

        logger.info(MODULE, 'Derived states computed');
      },
    }),
    {
      name: 'feed-storage',
      storage: createJSONStorage(() =>
        StorageManager.createZustandStorage('feed'),
      ),
      partialize: state => ({
        filters: state.filters,
        favoritesOnly: state.favoritesOnly,
        notificationsFavoritesOnly: state.notificationsFavoritesOnly,
        items: state.items.slice(0, 1000), // 提高持久化上限：最近 1000 条
      }),
      onRehydrateStorage: () => {
        return () => {
          try {
            const store = useFeedStore.getState();
            // 重建过滤与派生状态
            store.applyFilters();
            store.computeAllDerivedStates();
            logger.info(
              MODULE,
              'Rehydrated: filters & derived states recomputed',
            );
          } catch (e) {
            logger.warn(MODULE, 'onRehydrateStorage error', e);
          }
        };
      },
    },
  ),
);
