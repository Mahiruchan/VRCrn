import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { getAuthToken, getConfig } from '@/api/auth';
import { getCurrentUser } from '@/api/user';
import i18n from '@/i18n';
import { ApiError } from '@/services/errorHandler';
import { StorageManager } from '@/services/storage';
import { websocketService } from '@/services/websocket';
import type { VRChatConfig } from '@/types/vrchat';
import { logger } from '@/utils/logger';

import { cookieManager } from '@/services/cookieManager';
import { useToastStore } from './toast';
import type { User } from './user';

export interface SavedAccount {
  id: string;
  username: string;
  displayName: string;
  userIcon: string;
  currentAvatarThumbnailImageUrl: string;
  cookies: any[];
  lastUsed: number;
}

const MODULE = 'AuthStore';

interface AuthState {
  authToken: string | null;
  user: User | null;
  isLoggingIn: boolean;
  cachedConfig: VRChatConfig | null;
  savedAccounts: SavedAccount[];
  setAuthToken: (token: string | null, autoConnect?: boolean) => void;
  setUser: (user: User | null) => void;
  setIsLoggingIn: (loading: boolean) => void;
  setCachedConfig: (config: VRChatConfig) => void;
  logout: () => void;
  checkAuthStatus: (force?: boolean) => Promise<boolean>;
  fetchConfig: () => Promise<void>;
  saveAccount: () => void;
  removeAccount: (id: string) => void;
  loginWithAccount: (account: SavedAccount) => Promise<boolean>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      authToken: null,
      user: null,
      isLoggingIn: false,
      cachedConfig: null,
      savedAccounts: [],

      setAuthToken: (token, autoConnect = true) => {
        set({ authToken: token });

        // 如果设置了 token 且 autoConnect 为 true,初始化 WebSocket 连接
        if (token && autoConnect) {
          logger.info(MODULE, 'Connecting WebSocket with token');
          websocketService.connect().catch(error => {
            logger.warn(MODULE, 'WebSocket connection failed (non-critical)', error);
            // WebSocket 连接失败不影响应用使用
          });
        } else if (!token) {
          // Token 被清除，断开 WebSocket
          websocketService.disconnect();
        }
      },
      setUser: user => set({ user }),
      setIsLoggingIn: loading => set({ isLoggingIn: loading }),
      setCachedConfig: config => set({ cachedConfig: config }),

      logout: () => {
        // 断开 WebSocket
        websocketService.disconnect();

        set({
          authToken: null,
          user: null,
          cachedConfig: null,
        });

        // 不再清除整个存储，以保留 savedAccounts
        // const authStorage = StorageManager.getInstance('auth');
        // authStorage.delete('auth-storage');
        logger.info(MODULE, 'User logged out, session cleared');
      },

      checkAuthStatus: async (force = false) => {
        const { authToken } = get();
        if (!authToken && !force) return false;

        try {
          // 尝试获取当前用户信息来验证登录状态
          const user = await getCurrentUser();
          if (user) {
            set({ user });

            // 如果 authToken 丢失但验证成功（例如从保存的账号登录），恢复 authToken
            if (!authToken) {
              set({ authToken: user.id }); // 使用 user.id 作为临时 token，或者稍后获取真实 token
            }

            // 获取新的 WebSocket token（cookie 名称）
            try {
              const wsToken = await getAuthToken();

              if (wsToken) {
                logger.info(MODULE, 'Got WebSocket token, connecting...');
                // 如果之前没有 authToken，更新为真实的 token
                if (!authToken) {
                  set({ authToken: wsToken });
                }

                // 直接连接 WebSocket（token已在cookie中）
                websocketService.connect().catch(error => {
                  logger.warn(MODULE, 'WebSocket connection failed (non-critical)', error);
                });
              } else {
                logger.warn(MODULE, 'Failed to get WebSocket token, WebSocket disabled');
              }
            } catch (tokenError) {
              logger.warn(MODULE, 'Error getting WebSocket token', tokenError);
              // 没有 WebSocket 不影响应用基本功能
            }

            return true;
          }
        } catch (error) {
          // 如果获取用户信息失败，清除认证状态
          logger.info(MODULE, 'Auth check failed, logging out', error);
          get().logout();
          return false;
        }

        return false;
      },

      fetchConfig: async () => {
        try {
          const config = await getConfig();
          set({ cachedConfig: config });
        } catch (error: unknown) {
          const toastStore = useToastStore();

          // 处理 /config 接口的特殊错误
          if (error instanceof ApiError) {
            if (error.code === 'FORBIDDEN') {
              // VPN 检测
              toastStore.showError(i18n.t('errors.vpn_detected'));
              get().logout();
            } else if (error.code === 'UNAUTHORIZED') {
              // 未授权，需要重新登录
              toastStore.showError(i18n.t('errors.session_expired'));
              get().logout();
            } else {
              logger.error(MODULE, 'Failed to fetch config', error);
            }
          } else {
            logger.error(MODULE, 'Failed to fetch config', error);
          }

          throw error;
        }
      },

      saveAccount: () => {
        const { user } = get();
        if (!user) return;

        const cookies = cookieManager.getAllCookies();
        const newAccount: SavedAccount = {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          userIcon: user.userIcon,
          currentAvatarThumbnailImageUrl: user.currentAvatarThumbnailImageUrl,
          cookies,
          lastUsed: Date.now(),
        };

        set(state => {
          const existingIndex = state.savedAccounts.findIndex(a => a.id === user.id);
          let newAccounts = [...state.savedAccounts];

          if (existingIndex >= 0) {
            newAccounts[existingIndex] = newAccount;
          } else {
            newAccounts.push(newAccount);
          }

          // 按 lastUsed 排序
          newAccounts.sort((a, b) => b.lastUsed - a.lastUsed);

          return { savedAccounts: newAccounts };
        });

        logger.info(MODULE, 'Account saved', { username: user.username });
      },

      removeAccount: (id: string) => {
        set(state => ({
          savedAccounts: state.savedAccounts.filter(a => a.id !== id),
        }));
        logger.info(MODULE, 'Account removed', { id });
      },

      loginWithAccount: async (account: SavedAccount) => {
        logger.info(MODULE, 'Switching to saved account', { username: account.username });
        set({ isLoggingIn: true });

        try {
          // 1. 清除当前 cookies
          cookieManager.clearAll();

          // 2. 恢复 cookies
          account.cookies.forEach(cookie => {
            cookieManager.setCookie(cookie.name, cookie.value, {
              domain: cookie.domain,
              path: cookie.path,
              maxAge: cookie.expires ? (cookie.expires - Date.now()) / 1000 : undefined,
            });
          });

          // 3. 验证 auth
          const isValid = await get().checkAuthStatus(true);

          if (isValid) {
            // 更新 lastUsed
            get().saveAccount();
            // 获取配置
            get().fetchConfig().catch(console.error);
            return true;
          } else {
            logger.warn(MODULE, 'Saved account token expired');
            return false;
          }
        } catch (error) {
          logger.error(MODULE, 'Failed to login with saved account', error);
          return false;
        } finally {
          set({ isLoggingIn: false });
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => StorageManager.createZustandStorage('auth')),
      // 只持久化必要的字段
      partialize: state => ({
        authToken: state.authToken,
        user: state.user,
        cachedConfig: state.cachedConfig,
        savedAccounts: state.savedAccounts,
      }) as Partial<AuthState>,
    },
  ),
);
