import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';

import {getAuthToken,getConfig} from '@/api/auth';
import {getCurrentUser} from '@/api/user';
import i18n from '@/i18n';
import {ApiError} from '@/services/errorHandler';
import {StorageManager} from '@/services/storage';
import {websocketService} from '@/services/websocket';
import type {VRChatConfig} from '@/types/vrchat';
import {logger} from '@/utils/logger';

import {useToastStore} from './toast';
import type {User} from './user';

const MODULE = 'AuthStore';

interface AuthState {
  authToken: string | null;
  user: User | null;
  isLoggingIn: boolean;
  cachedConfig: VRChatConfig | null;
  setAuthToken: (token: string | null, autoConnect?: boolean) => void;
  setUser: (user: User | null) => void;
  setIsLoggingIn: (loading: boolean) => void;
  setCachedConfig: (config: VRChatConfig) => void;
  logout: () => void;
  checkAuthStatus: () => Promise<boolean>;
  fetchConfig: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      authToken: null,
      user: null,
      isLoggingIn: false,
      cachedConfig: null,

      setAuthToken: (token, autoConnect = true) => {
        set({authToken: token});
        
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
      setUser: user => set({user}),
      setIsLoggingIn: loading => set({isLoggingIn: loading}),
      setCachedConfig: config => set({cachedConfig: config}),

      logout: () => {
        // 断开 WebSocket
        websocketService.disconnect();
        
        set({
          authToken: null,
          user: null,
          cachedConfig: null,
        });
        
        // 清空持久化存储
        const authStorage = StorageManager.getInstance('auth');
        authStorage.delete('auth-storage');
        logger.info(MODULE, 'User logged out, storage cleared');
      },

      checkAuthStatus: async () => {
        const {authToken} = get();
        if (!authToken) return false;

        try {
          // 尝试获取当前用户信息来验证登录状态
          const user = await getCurrentUser();
          if (user) {
            set({user});
            
            // 获取新的 WebSocket token（cookie 名称）
            try {
              const wsToken = await getAuthToken();
              
              if (wsToken) {
                logger.info(MODULE, 'Got WebSocket token, connecting...');
                // 不更新 authToken，因为那是用于 API 的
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
          set({cachedConfig: config});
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
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => StorageManager.createZustandStorage('auth')),
      // 只持久化必要的字段
      partialize: state => ({
        authToken: state.authToken,
        user: state.user,
        cachedConfig: state.cachedConfig,
      }) as Partial<AuthState>,
    },
  ),
);
