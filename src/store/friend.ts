import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';

import {getFriends} from '@/api/friend';
import i18n from '@/i18n';
import {StorageManager} from '@/services/storage';
import {VRCApiError} from '@/types/api';
import type {Friend} from '@/types/friend';
import {logger} from '@/utils/logger';

import {useToastStore} from './toast';

const MODULE = 'FriendStore';

export interface FriendState {
  friends: Friend[];
  onlineFriends: Friend[];
  offlineFriends: Friend[];
  favorites: string[]; // 本地关心好友 ID 列表
  loading: boolean;
  error: string | null;
  fetchFriends: (params?: {
    n?: number;
    offset?: number;
    offline?: boolean;
  }) => Promise<void>;
  updateFriend: (friend: Partial<Friend> & {id: string}) => void;
  addFriend: (friend: Friend) => void;
  removeFriend: (userId: string) => void;
  toggleFavorite: (userId: string) => void;
  setFavorite: (userId: string, isFavorite: boolean) => void;
  getFavorites: () => string[];
  getIsFavorite: (userId: string) => boolean;
  // Computed properties for friend counts
  getOnlineFriends: () => Friend[];
  getOfflineFriends: () => Friend[];
  getAllFriends: () => Friend[];
  getOnlineCount: () => number;
  getOfflineCount: () => number;
  getTotalCount: () => number;
}

export const useFriendStore = create<FriendState>()(
  persist(
    (set, get) => ({
      friends: [],
      onlineFriends: [],
      offlineFriends: [],
      favorites: [],
      loading: false,
      error: null,
      async fetchFriends(params = {n: 50, offset: 0}) {
        set({loading: true, error: null});
        try {
          const list = await getFriends(params);
          const favorites = get().favorites;

          // 调试：打印第一个好友的完整数据结构
          if (list.length > 0) {
            logger.debug(MODULE, 'Friend data structure sample', {
              sample: list[0],
              fields: Object.keys(list[0]),
            });
          }

          const mergedList = list.map(f => ({
            ...f,
            isFavorite: favorites.includes(f.id),
          }));
          
          // 根据offline参数分别存储好友数据
          if (params.offline === true) {
            // 获取离线好友
            if (params.offset) {
              set({offlineFriends: [...get().offlineFriends, ...mergedList]});
            } else {
              set({offlineFriends: mergedList});
            }
          } else if (params.offline === false) {
            // 获取在线好友
            if (params.offset) {
              set({onlineFriends: [...get().onlineFriends, ...mergedList]});
            } else {
              set({onlineFriends: mergedList});
            }
          } else {
            // 获取所有好友（兼容旧逻辑）
            if (params.offset) {
              set({friends: [...get().friends, ...mergedList]});
            } else {
              set({friends: mergedList});
            }
          }
          
          useToastStore
            .getState()
            .showSuccess(i18n.t('messages.friends_loaded', {count: mergedList.length}));
          logger.info(MODULE, `Loaded ${mergedList.length} friends`, {
            offset: params.offset,
            total: get().friends.length,
          });
        } catch (e: unknown) {
          let errorMessage = i18n.t('errors.friends.fetch_failed');

          if (e instanceof VRCApiError) {
            if (e.isForbidden) {
              errorMessage = i18n.t('errors.friends.access_forbidden');
            } else if (e.isUnauthorized) {
              errorMessage = i18n.t('errors.friends.auth_required');
            } else if (e.isRateLimited) {
              errorMessage = i18n.t('errors.friends.rate_limited');
            } else if (e.statusCode === 0) {
              errorMessage = i18n.t('errors.friends.network_error');
            } else {
              errorMessage = i18n.t('errors.friends.api_error', {
                statusCode: e.statusCode,
                description: e.description,
              });
            }
          }

          set({error: errorMessage});

          // 显示错误提示
          logger.error(MODULE, 'Failed to fetch friends', {
            error: e,
            params,
          });
          
          useToastStore.getState().showError(errorMessage, {
            label: i18n.t('common.retry'),
            onPress: () => {
              get().fetchFriends(params);
            },
          });
        } finally {
          set({loading: false});
        }
      },

      updateFriend: (friend: Partial<Friend> & {id: string}) => {
        const {friends, favorites} = get();
        const index = friends.findIndex(f => f.id === friend.id);
        if (index !== -1) {
          const isFav = favorites.includes(friend.id);
          const prev = friends[index];
          const updated: Friend = {
            ...prev,
            ...friend,
            // 保持收藏状态优先级：传入值 > 之前值 > 本地收藏列表
            isFavorite: friend.isFavorite ?? prev.isFavorite ?? isFav,
          } as Friend;
          const updatedFriends = [...friends];
          updatedFriends[index] = updated;
          set({friends: updatedFriends});
        }
      },

      addFriend: (friend: Friend) => {
        const {friends, favorites} = get();
        if (!friends.find(f => f.id === friend.id)) {
          const isFav = favorites.includes(friend.id);
          set({
            friends: [
              {...friend, isFavorite: friend.isFavorite ?? isFav},
              ...friends,
            ],
          });
        }
      },

      removeFriend: (userId: string) => {
        const {friends} = get();
        set({friends: friends.filter(f => f.id !== userId)});
      },

      toggleFavorite: (userId: string) => {
        const {favorites, friends} = get();
        let newFavorites: string[];
        let isFav: boolean;
        if (favorites.includes(userId)) {
          newFavorites = favorites.filter(id => id !== userId);
          isFav = false;
        } else {
          newFavorites = [userId, ...favorites];
          isFav = true;
        }
        // 更新好友数组中的 isFavorite 标记
        const updatedFriends = friends.map(f =>
          f.id === userId ? {...f, isFavorite: isFav} : f,
        );
        set({favorites: newFavorites, friends: updatedFriends});
      },

      setFavorite: (userId: string, isFavorite: boolean) => {
        const {favorites, friends} = get();
        const exists = favorites.includes(userId);
        let newFavorites = favorites;
        if (isFavorite && !exists) {
          newFavorites = [userId, ...favorites];
        } else if (!isFavorite && exists) {
          newFavorites = favorites.filter(id => id !== userId);
        }
        const updatedFriends = friends.map(f =>
          f.id === userId ? {...f, isFavorite} : f,
        );
        set({favorites: newFavorites, friends: updatedFriends});
      },

      getFavorites: () => get().favorites,
      getIsFavorite: (userId: string) => get().favorites.includes(userId),
      
      // Computed properties for friend counts - similar to VRCX implementation
      getOnlineFriends: () => {
        return get().onlineFriends;
      },
      
      getOfflineFriends: () => {
        return get().offlineFriends;
      },
      
      getAllFriends: () => [...get().onlineFriends, ...get().offlineFriends],
      
      getOnlineCount: () => {
        return get().onlineFriends.length;
      },
      
      getOfflineCount: () => {
        return get().offlineFriends.length;
      },

      getTotalCount: () => get().onlineFriends.length + get().offlineFriends.length,
    }),
    {
      name: 'friend-storage',
      storage: createJSONStorage(() => StorageManager.createZustandStorage('friends')),
    },
  ),
);
