/**
 * 主题状态管理
 *
 * 管理应用的深浅主题切换
 */
import {MMKV} from 'react-native-mmkv';
import {Appearance} from 'react-native';

import {create} from 'zustand';
import {createJSONStorage,persist} from 'zustand/middleware';

import {type AppTheme,darkTheme, lightTheme} from '@/styles/theme';

const storage = new MMKV({
  id: 'theme-storage',
});

const zustandStorage = {
  getItem: (name: string) => {
    const value = storage.getString(name);
    return value ?? null;
  },
  setItem: (name: string, value: string) => {
    storage.set(name, value);
  },
  removeItem: (name: string) => {
    storage.delete(name);
  },
};

export type ThemeMode = 'light' | 'dark' | 'auto';

// 获取系统当前的主题模式
const getSystemColorScheme = (): boolean => {
  const colorScheme = Appearance.getColorScheme();
  return colorScheme === 'dark';
};

// 获取初始主题模式（从持久化存储读取）
const getInitialThemeMode = (): ThemeMode => {
  try {
    const savedThemeState = storage.getString('theme-storage');
    if (savedThemeState) {
      const parsed = JSON.parse(savedThemeState);
      const savedMode = parsed?.state?.mode;
      if (savedMode === 'light' || savedMode === 'dark' || savedMode === 'auto') {
        console.log('[Theme] Using saved theme mode:', savedMode);
        return savedMode;
      }
    }
  } catch (error) {
    console.warn('[Theme] Failed to read saved theme mode:', error);
  }

  console.log('[Theme] Using default theme mode: auto');
  return 'auto';
};

// 根据模式和系统主题计算实际主题
const calculateTheme = (mode: ThemeMode, systemDark: boolean): AppTheme => {
  if (mode === 'auto') {
    return systemDark ? darkTheme : lightTheme;
  }
  return mode === 'dark' ? darkTheme : lightTheme;
};

interface ThemeState {
  /**
   * 主题模式：light, dark, auto（跟随系统）
   */
  mode: ThemeMode;

  /**
   * 当前激活的主题对象
   */
  theme: AppTheme;

  /**
   * 系统深色模式状态（仅当mode为auto时有效）
   */
  systemDark: boolean;

  /**
   * 设置主题模式
   */
  setMode: (mode: ThemeMode) => void;

  /**
   * 设置系统深色模式状态
   */
  setSystemDark: (isDark: boolean) => void;

  /**
   * 切换深浅主题
   */
  toggleTheme: () => void;

  /**
   * 获取当前是否为深色主题
   */
  isDark: () => boolean;
}

// 计算初始值
const initialMode = getInitialThemeMode();
const initialSystemDark = getSystemColorScheme();
const initialTheme = calculateTheme(initialMode, initialSystemDark);

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      // 使用计算好的初始值，确保启动时主题正确
      mode: initialMode,
      theme: initialTheme,
      systemDark: initialSystemDark,

      setMode: (mode: ThemeMode) => {
        set((state) => {
          const newTheme = calculateTheme(mode, state.systemDark);
          return {
            mode,
            theme: newTheme,
          };
        });
      },

      setSystemDark: (isDark: boolean) => {
        set((state) => {
          const newTheme = calculateTheme(state.mode, isDark);
          return {
            systemDark: isDark,
            theme: newTheme,
          };
        });
      },

      toggleTheme: () => {
        set((state) => {
          const currentIsDark = state.theme.dark;
          const newMode: ThemeMode = currentIsDark ? 'light' : 'dark';
          const newTheme = currentIsDark ? lightTheme : darkTheme;

          return {
            mode: newMode,
            theme: newTheme,
          };
        });
      },

      isDark: () => {
        return get().theme.dark;
      },
    }),
    {
      name: 'theme-storage',
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        mode: state.mode,
      }),
      // 恢复持久化状态后，根据恢复的 mode 和当前系统主题重新计算 theme
      onRehydrateStorage: () => (state) => {
        if (state) {
          const currentSystemDark = getSystemColorScheme();
          const correctTheme = calculateTheme(state.mode, currentSystemDark);

          console.log('[Theme] Rehydrated - mode:', state.mode, 'systemDark:', currentSystemDark);

          // 更新 systemDark 和 theme 以确保一致性
          state.systemDark = currentSystemDark;
          state.theme = correctTheme;
        }
      },
    },
  ),
);
