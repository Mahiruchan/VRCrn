/**
 * 应用主题Hook
 *
 * 简化主题使用，提供统一的主题访问接口
 */
import {useTheme as usePaperTheme} from 'react-native-paper';

import {useThemeStore} from '@/store/theme';
import type {AppTheme} from '@/styles/theme';

export interface UseAppThemeReturn {
  /**
   * 当前主题对象（来自我们的theme.ts）
   */
  theme: AppTheme;

  /**
   * Paper主题对象（用于Paper组件）
   */
  paperTheme: ReturnType<typeof usePaperTheme>;

  /**
   * 是否为深色模式
   */
  isDark: boolean;

  /**
   * 切换主题
   */
  toggleTheme: () => void;

  /**
   * 设置主题模式
   */
  setThemeMode: (mode: 'light' | 'dark' | 'auto') => void;
}

/**
 * 使用应用主题
 *
 * @example
 * ```tsx
 * const {theme, isDark} = useAppTheme();
 * <View style={{backgroundColor: theme.colors.background}}>
 *   <Text style={{color: theme.colors.text.primary}}>Hello</Text>
 * </View>
 * ```
 */
export function useAppTheme(): UseAppThemeReturn {
  const {theme, toggleTheme, setMode, isDark} = useThemeStore();
  const paperTheme = usePaperTheme();

  return {
    theme,
    paperTheme,
    isDark: isDark(),
    toggleTheme,
    setThemeMode: setMode,
  };
}

export default useAppTheme;
