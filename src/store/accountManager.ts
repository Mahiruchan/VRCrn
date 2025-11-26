/**
 * 账号管理状态
 *
 * 管理多个账号的存储、切换和快速登录
 */
import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';

// Local imports with error handling
import {StorageManager} from '@/services/storage';
import type {User} from '@/store/user';
import {logger} from '@/utils/logger';

// Fallback implementations for development
const safeStorageManager = StorageManager || {
  createZustandStorage: (id: string) => ({
    getItem: (name: string) => null,
    setItem: (name: string, value: string) => {},
    removeItem: (name: string) => {},
  }),
};

const safeLogger = logger || {
  info: (...args: any[]) => console.log('[AccountManager]', ...args),
  warn: (...args: any[]) => console.warn('[AccountManager]', ...args),
  debug: (...args: any[]) => console.debug('[AccountManager]', ...args),
};

const MODULE = 'AccountManagerStore';

export interface StoredAccount {
  /** 账号唯一标识符 */
  id: string;

  /** 用户名 */
  username: string;

  /** 用户显示名称 */
  displayName: string;

  /** 用户头像URL */
  avatarUrl?: string;

  /** 认证Token */
  authToken: string;

  /** 用户信息 */
  user: User;

  /** 最后登录时间 */
  lastLoginTime: number;

  /** 是否是当前活跃账号 */
  isActive: boolean;

  /** 登录方式（basic, 2fa等） */
  loginMethod?: string;
}

interface AccountManagerState {
  /** 存储的账号列表 */
  accounts: StoredAccount[];

  /** 添加账号 */
  addAccount: (
    account: Omit<StoredAccount, 'id' | 'lastLoginTime' | 'isActive'>,
  ) => void;

  /** 移除账号 */
  removeAccount: (accountId: string) => void;

  /** 切换账号 */
  switchAccount: (accountId: string) => void;

  /** 设置当前活跃账号 */
  setActiveAccount: (accountId: string) => void;

  /** 获取当前活跃账号 */
  getActiveAccount: () => StoredAccount | null;

  /** 更新账号信息 */
  updateAccount: (accountId: string, updates: Partial<StoredAccount>) => void;

  /** 清空所有账号 */
  clearAllAccounts: () => void;

  /** 获取最近登录的账号 */
  getRecentAccount: () => StoredAccount | null;
}

export const useAccountManagerStore = create<AccountManagerState>()(
  persist(
    (set, get) => ({
      accounts: [] as StoredAccount[],

      addAccount: accountData => {
        set(state => {
          // 生成唯一ID（使用时间戳+随机数）
          const newAccount: StoredAccount = {
            ...accountData,
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            lastLoginTime: Date.now(),
            isActive: true,
          };

          // 标记其他账号为非活跃
          const updatedAccounts = state.accounts.map(account => ({
            ...account,
            isActive: false,
          }));

          safeLogger.info(MODULE, 'Added new account', {
            username: newAccount.username,
            displayName: newAccount.displayName,
            totalAccounts: updatedAccounts.length + 1,
          });

          return {
            accounts: [...updatedAccounts, newAccount],
          };
        });
      },

      removeAccount: accountId => {
        set(state => {
          const accountIndex = state.accounts.findIndex(
            acc => acc.id === accountId,
          );
          if (accountIndex === -1) {
            safeLogger.warn(MODULE, 'Attempted to remove non-existent account', {
              accountId,
            });
            return state;
          }

          const account = state.accounts[accountIndex];
          const updatedAccounts = state.accounts.filter(
            acc => acc.id !== accountId,
          );

          safeLogger.info(MODULE, 'Removed account', {
            username: account.username,
            displayName: account.displayName,
            totalAccounts: updatedAccounts.length,
          });

          // 如果删除的是活跃账号，激活最近的账号
          if (account.isActive && updatedAccounts.length > 0) {
            updatedAccounts[0] = {
              ...updatedAccounts[0],
              isActive: true,
            };
          }

          return {
            accounts: updatedAccounts,
          };
        });
      },

      switchAccount: accountId => {
        set(state => {
          const account = state.accounts.find(acc => acc.id === accountId);
          if (!account) {
            safeLogger.warn(MODULE, 'Attempted to switch to non-existent account', {
              accountId,
            });
            return state;
          }

          safeLogger.info(MODULE, 'Switching account', {
            from: state.accounts.find(acc => acc.isActive)?.username,
            to: account.username,
          });

          // 更新所有账号的活跃状态
          const updatedAccounts = state.accounts.map(acc => ({
            ...acc,
            isActive: acc.id === accountId,
            lastLoginTime:
              acc.id === accountId ? Date.now() : acc.lastLoginTime,
          }));

          return {
            accounts: updatedAccounts,
          };
        });
      },

      setActiveAccount: accountId => {
        set(state => {
          const updatedAccounts = state.accounts.map(acc => ({
            ...acc,
            isActive: acc.id === accountId,
          }));

          return {
            accounts: updatedAccounts,
          };
        });
      },

      getActiveAccount: () => {
        const state = get();
        const accounts = Array.isArray(state.accounts) ? state.accounts : [];
        return accounts.find(acc => acc.isActive) || null;
      },

      updateAccount: (accountId, updates) => {
        set(state => {
          const updatedAccounts = state.accounts.map(acc =>
            acc.id === accountId ? {...acc, ...updates} : acc,
          );

          safeLogger.debug(MODULE, 'Updated account', {accountId, updates});

          return {
            accounts: updatedAccounts,
          };
        });
      },

      clearAllAccounts: () => {
        safeLogger.info(MODULE, 'Cleared all accounts');
        set({accounts: []});
      },

      getRecentAccount: () => {
        const state = get();
        const accounts = Array.isArray(state.accounts) ? state.accounts : [];
        if (accounts.length === 0) return null;

        // 按最后登录时间排序，获取最近的账号
        return [...accounts].sort(
          (a, b) => b.lastLoginTime - a.lastLoginTime,
        )[0];
      },
    }),
    {
      name: 'account-manager-storage',
      storage: createJSONStorage(() =>
        safeStorageManager.createZustandStorage('account-manager'),
      ),
      // 持久化所有账号信息
      partialize: state =>
        ({
          accounts: state.accounts,
        }) as Partial<AccountManagerState>,
      // 重 hydration 时的处理
      onRehydrateStorage: () => state => {
        if (state) {
          // 确保 accounts 数组始终存在且有效
          const validAccounts = Array.isArray(state.accounts) ? state.accounts : [];

          if (validAccounts.length > 0) {
            // 确保只有一个活跃账号
            const activeAccounts = validAccounts.filter(acc => acc.isActive);
            if (activeAccounts.length !== 1) {
              safeLogger.warn(
                MODULE,
                'Multiple active accounts found during rehydration',
                {
                  activeCount: activeAccounts.length,
                  totalAccounts: validAccounts.length,
                },
              );

              // 标记第一个账号为活跃
              const updatedAccounts = validAccounts.map((acc, index) => ({
                ...acc,
                isActive: index === 0,
              }));

              return {
                accounts: updatedAccounts,
              };
            }
          }

          // 如果原始 accounts 不是数组，返回空数组
          if (!Array.isArray(state.accounts)) {
            return {
              accounts: [] as StoredAccount[],
            };
          }
        }
      },
    },
  ),
);