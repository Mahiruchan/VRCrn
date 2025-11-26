import {MMKV} from 'react-native-mmkv';

import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';

import type {FavoriteWorld, World} from '@/api/world';
import {getFavoriteWorlds,getWorldById, searchWorlds} from '@/api/world';
import i18n from '@/i18n';
import {logger} from '@/utils/logger';

const MODULE = 'WorldStore';

// 创建 MMKV 实例用于世界缓存
const worldStorage = new MMKV({
  id: 'world-storage',
});

// Zustand MMKV storage adapter
const mmkvStorage = {
  getItem: (name: string) => {
    const value = worldStorage.getString(name);
    return value ?? null;
  },
  setItem: (name: string, value: string) => {
    worldStorage.set(name, value);
  },
  removeItem: (name: string) => {
    worldStorage.delete(name);
  },
};

interface WorldState {
  // 原有的列表功能
  worlds: World[];
  favoriteWorlds: FavoriteWorld[];
  currentWorld: World | null;
  loading: boolean;
  error: string | null;

  // 新增：全局缓存（核心功能）
  worldCache: Map<string, World & {_cachedAt?: number}>;
  loadingWorlds: Set<string>;
  failedWorlds: Set<string>;

  // 原有Actions
  fetchWorlds: (params?: {
    search?: string;
    featured?: boolean;
    sort?: 'popularity' | 'heat' | 'trust' | 'shuffle' | 'favorites' | 'reportScore';
    n?: number;
    offset?: number;
  }) => Promise<void>;
  fetchWorldById: (worldId: string) => Promise<void>;
  fetchFavoriteWorlds: (params?: {n?: number; offset?: number}) => Promise<void>;
  clearError: () => void;
  reset: () => void;

  // 新增：缓存相关Actions（核心功能）
  getWorld: (worldId: string) => Promise<World>;
  getCachedWorld: (worldId: string) => World | undefined;
  getWorlds: (worldIds: string[]) => Promise<World[]>;
  clearWorldCache: () => void;
}

const initialState = {
  worlds: [],
  favoriteWorlds: [],
  currentWorld: null,
  loading: false,
  error: null,
  worldCache: new Map<string, World & {_cachedAt?: number}>(),
  loadingWorlds: new Set<string>(),
  failedWorlds: new Set<string>(),
};

export const useWorldStore = create<WorldState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // ============ 原有功能 ============
      fetchWorlds: async params => {
        set({loading: true, error: null});
        try {
          const worlds = await searchWorlds(params || {});
          set({worlds, loading: false});
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : i18n.t('errors.world.fetch_list_failed'),
            loading: false,
          });
        }
      },

      fetchWorldById: async worldId => {
        set({loading: true, error: null});
        try {
          const world = await getWorldById(worldId);
          set({currentWorld: world, loading: false});
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : i18n.t('errors.world.fetch_detail_failed'),
            loading: false,
          });
        }
      },

      fetchFavoriteWorlds: async params => {
        set({loading: true, error: null});
        try {
          const favoriteWorlds = await getFavoriteWorlds(params);
          set({favoriteWorlds, loading: false});
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : i18n.t('errors.world.fetch_favorites_failed'),
            loading: false,
          });
        }
      },

      clearError: () => set({error: null}),

      reset: () => set(initialState),

      // ============ 新增：缓存功能（核心） ============

      /**
       * 获取缓存的世界数据（同步）
       */
      getCachedWorld: (worldId: string) => {
        return get().worldCache.get(worldId);
      },

      /**
       * 获取世界数据（带缓存和去重）- VRCX模式
       */
      getWorld: async (worldId: string) => {
        // 1. 检查缓存
        const cached = get().worldCache.get(worldId);
        if (cached) {
          logger.debug(MODULE, 'Cache hit', {worldId, name: cached.name});
          return cached;
        }

        // 2. 检查是否已失败（避免反复重试）
        if (get().failedWorlds.has(worldId)) {
          logger.warn(MODULE, 'Previous request failed, skipping', {worldId});
          throw new Error(i18n.t('errors.world.request_failed', {worldId}));
        }

        // 3. 检查是否正在请求（防止重复）
        if (get().loadingWorlds.has(worldId)) {
          logger.debug(MODULE, 'Waiting for existing request', {worldId});
          // 等待正在进行的请求完成
          return new Promise<World>((resolve, reject) => {
            const checkInterval = setInterval(() => {
              const cached = get().worldCache.get(worldId);
              const isLoading = get().loadingWorlds.has(worldId);
              const hasFailed = get().failedWorlds.has(worldId);

              if (cached) {
                clearInterval(checkInterval);
                resolve(cached);
              } else if (!isLoading || hasFailed) {
                clearInterval(checkInterval);
                reject(new Error(i18n.t('errors.world.request_failed', {worldId})));
              }
            }, 100);

            // 超时保护（10秒）
            setTimeout(() => {
              clearInterval(checkInterval);
              reject(new Error(i18n.t('errors.world.request_timeout', {worldId})));
            }, 10000);
          });
        }

        // 4. 标记为正在请求
        set(state => ({
          loadingWorlds: new Set([...state.loadingWorlds, worldId]),
        }));

        try {
          logger.info(MODULE, 'Requesting world info', {worldId});
          const world = await getWorldById(worldId);

          // 添加缓存时间戳
          const worldData = {
            ...world,
            _cachedAt: Date.now(),
          };

          // 5. 存入缓存
          set(state => {
            const newCache = new Map(state.worldCache);
            newCache.set(worldId, worldData);

            const newLoading = new Set(state.loadingWorlds);
            newLoading.delete(worldId);

            return {
              worldCache: newCache,
              loadingWorlds: newLoading,
            };
          });

          logger.info(MODULE, 'World cached successfully', {worldId, name: world.name});
          return worldData;
        } catch (error: unknown) {
          logger.error(MODULE, 'Request failed', {worldId, error});

          // 6. 标记为失败（避免反复重试）
          set(state => {
            const newLoading = new Set(state.loadingWorlds);
            newLoading.delete(worldId);

            const newFailed = new Set(state.failedWorlds);
            newFailed.add(worldId);

            return {
              loadingWorlds: newLoading,
              failedWorlds: newFailed,
            };
          });

          throw error;
        }
      },

      /**
       * 批量获取世界数据（顺序请求，避免速率限制）
       */
      getWorlds: async (worldIds: string[]) => {
        const uniqueIds = [...new Set(worldIds)]; // 去重
        const results: World[] = [];

        logger.info(MODULE, 'Batch requesting worlds', {count: uniqueIds.length});

        for (const worldId of uniqueIds) {
          try {
            const world = await get().getWorld(worldId);
            results.push(world);

            // 添加延迟，避免触发速率限制（每个请求间隔150ms）
            if (uniqueIds.indexOf(worldId) < uniqueIds.length - 1) {
              await new Promise<void>(resolve => setTimeout(() => resolve(), 150));
            }
          } catch (error) {
            logger.warn(MODULE, 'Skipping failed world', {worldId, error});
            // 继续处理下一个
          }
        }

        logger.info(MODULE, 'Batch request completed', {
          success: results.length,
          total: uniqueIds.length
        });
        return results;
      },

      /**
       * 清除世界缓存
       */
      clearWorldCache: () => {
        logger.info(MODULE, 'Clearing world cache');
        set({
          worldCache: new Map(),
          loadingWorlds: new Set(),
          failedWorlds: new Set(),
        });
      },
    }),
    {
      name: 'world-storage',
      storage: createJSONStorage(() => mmkvStorage),

      // 只持久化worldCache（不持久化loading和failed状态）
      partialize: state => ({
        worldCache: Array.from(state.worldCache.entries()),
      }),

      // 反序列化Map
      onRehydrateStorage: () => state => {
        if (state) {
          logger.info(MODULE, 'Restoring cache data');
          const entries = Array.isArray(state.worldCache)
            ? (state.worldCache as [string, (World & {_cachedAt?: number})][])
            : [];
          state.worldCache = new Map<string, World & {_cachedAt?: number}>(entries);
          state.loadingWorlds = new Set();
          state.failedWorlds = new Set();

          logger.info(MODULE, 'Cache restored', {cacheSize: state.worldCache.size});
        }
      },
    }
  )
);
