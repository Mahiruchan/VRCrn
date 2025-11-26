/**
 * 主题系统 - Design Tokens
 *
 * 统一管理应用的颜色、间距、字体等设计规范，支持深浅主题切换
 */

/**
 * 浅色主题颜色
 */
export const lightColors = {
  // 主色 (Material You)
  primary: '#6750A4',
  primaryLight: '#F3F0FF',
  primaryVariant: '#3700B3',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EADDFF',
  onPrimaryContainer: '#21005D',

  secondary: '#03DAC6',
  secondaryVariant: '#018786',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#B2F4EA',
  onSecondaryContainer: '#002020',

  tertiary: '#7D5260',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFD8E4',
  onTertiaryContainer: '#31111D',

  // 背景色
  background: '#F5F5F5',
  onBackground: '#1C1B1F',
  surface: '#FFFFFF',
  onSurface: '#1C1B1F',
  surfaceVariant: '#F0F0F0',
  onSurfaceVariant: '#49454F',

  // 错误和状态
  error: '#F44336',
  errorDark: '#B00020',
  onError: '#FFFFFF',
  errorContainer: '#F9DEDC',
  onErrorContainer: '#410E0B',

  success: '#4CAF50',
  onSuccess: '#FFFFFF',
  successContainer: '#C8E6C9',
  onSuccessContainer: '#1B5E20',

  warning: '#FF9800',
  onWarning: '#FFFFFF',
  warningContainer: '#FFE0B2',
  onWarningContainer: '#E65100',

  info: '#2196F3',
  onInfo: '#FFFFFF',
  infoContainer: '#BBDEFB',
  onInfoContainer: '#0D47A1',

  // 文本颜色
  text: {
    primary: '#000000',
    secondary: '#666666',
    tertiary: '#999999',
    disabled: '#999999',
    hint: '#AAAAAA',
    inverse: '#FFFFFF',
  },

  // 边框和分隔线
  divider: '#E0E0E0',
  border: '#CCCCCC',
  borderLight: '#D0D0D0',
  outline: '#79747E',
  outlineVariant: '#CAC4D0',

  // 透明度变体
  overlay: 'rgba(0, 0, 0, 0.5)',
  backdrop: 'rgba(0, 0, 0, 0.3)',
  scrim: 'rgba(0, 0, 0, 0.32)',

  // VRChat 特定颜色
  vrchat: {
    online: '#4CAF50',
    active: '#2196F3',
    offline: '#9E9E9E',
    busy: '#FF9800',
    error: '#F44336',
  },

  // VRChat 用户等级颜色
  trustRank: {
    trusted: '#8143E6',
    known: '#FF7B42',
    user: '#2BCF5C',
    newUser: '#1778FF',
    visitor: '#CCCCCC',
  },

  // 功能性颜色
  link: '#2196F3',
  disabled: '#E0E0E0',
  favorite: '#FFD700',
  favoriteAlt: '#FFB300',
  heart: '#F44336',
  notification: '#FF5722',

  // 状态指示器
  statusIndicator: {
    active: '#4CAF50',
    joinMe: '#2196F3',
    askMe: '#FF9800',
    busy: '#F44336',
    offline: '#9E9E9E',
  },

  // 特殊用途
  magenta: '#ff00ff',
  purple: '#9C27B0',
  cyan: '#00BCD4',
  neutral: '#9E9E9E',
  placeholder: '#E8E8E8',

  // 日志级别颜色
  log: {
    error: '#f44336',
    warn: '#ff9800',
    info: '#2196f3',
    debug: '#9e9e9e',
    default: '#000000',
  },

  // 卡片和表面
  card: '#FFFFFF',
  cardElevated: '#FFFFFF',
} as const;

/**
 * 深色主题颜色
 */
export const darkColors = {
  // 主色 (Material You - Dark)
  primary: '#D0BCFF',
  primaryLight: '#4A3A6B',
  primaryVariant: '#BB86FC',
  onPrimary: '#381E72',
  primaryContainer: '#4F378B',
  onPrimaryContainer: '#EADDFF',

  secondary: '#80CBC4',
  secondaryVariant: '#03DAC6',
  onSecondary: '#003737',
  secondaryContainer: '#004F4F',
  onSecondaryContainer: '#B2F4EA',

  tertiary: '#EFB8C8',
  onTertiary: '#492532',
  tertiaryContainer: '#633B48',
  onTertiaryContainer: '#FFD8E4',

  // 背景色
  background: '#1C1B1F',
  onBackground: '#E6E1E5',
  surface: '#1C1B1F',
  onSurface: '#E6E1E5',
  surfaceVariant: '#2B2930',
  onSurfaceVariant: '#CAC4D0',

  // 错误和状态
  error: '#F2B8B5',
  errorDark: '#CF6679',
  onError: '#601410',
  errorContainer: '#8C1D18',
  onErrorContainer: '#F9DEDC',

  success: '#81C784',
  onSuccess: '#1B5E20',
  successContainer: '#2E7D32',
  onSuccessContainer: '#C8E6C9',

  warning: '#FFB74D',
  onWarning: '#E65100',
  warningContainer: '#EF6C00',
  onWarningContainer: '#FFE0B2',

  info: '#64B5F6',
  onInfo: '#0D47A1',
  infoContainer: '#1565C0',
  onInfoContainer: '#BBDEFB',

  // 文本颜色
  text: {
    primary: '#FFFFFF',
    secondary: '#AAAAAA',
    tertiary: '#888888',
    disabled: '#666666',
    hint: '#777777',
    inverse: '#000000',
  },

  // 边框和分隔线
  divider: '#3A3A3A',
  border: '#4A4A4A',
  borderLight: '#3F3F3F',
  outline: '#938F99',
  outlineVariant: '#49454F',

  // 透明度变体
  overlay: 'rgba(0, 0, 0, 0.7)',
  backdrop: 'rgba(0, 0, 0, 0.5)',
  scrim: 'rgba(0, 0, 0, 0.5)',

  // VRChat 特定颜色（保持一致，便于识别）
  vrchat: {
    online: '#66BB6A',
    active: '#42A5F5',
    offline: '#BDBDBD',
    busy: '#FFA726',
    error: '#EF5350',
  },

  // VRChat 用户等级颜色（深色模式下稍微调亮）
  trustRank: {
    trusted: '#9C6EF5',
    known: '#FF9866',
    user: '#4DD978',
    newUser: '#4B9FFF',
    visitor: '#E0E0E0',
  },

  // 功能性颜色
  link: '#64B5F6',
  disabled: '#3A3A3A',
  favorite: '#FFD54F',
  favoriteAlt: '#FFCA28',
  heart: '#EF5350',
  notification: '#FF6E40',

  // 状态指示器
  statusIndicator: {
    active: '#66BB6A',
    joinMe: '#42A5F5',
    askMe: '#FFA726',
    busy: '#EF5350',
    offline: '#BDBDBD',
  },

  // 特殊用途
  magenta: '#ff33ff',
  purple: '#BA68C8',
  cyan: '#26C6DA',
  neutral: '#BDBDBD',
  placeholder: '#3A3A3A',

  // 日志级别颜色
  log: {
    error: '#ef5350',
    warn: '#ffa726',
    info: '#42a5f5',
    debug: '#bdbdbd',
    default: '#ffffff',
  },

  // 卡片和表面
  card: '#252429',
  cardElevated: '#2D2C31',
} as const;

/**
 * 间距系统（基于 8px 网格）
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

/**
 * 字体系统
 */
export const typography = {
  fontSize: {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  fontWeight: {
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

/**
 * 圆角系统
 */
export const borderRadius = {
  none: 0,
  sm: 4,
  base: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

/**
 * 阴影系统
 */
export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.18,
    shadowRadius: 1.0,
    elevation: 1,
  },
  base: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.23,
    shadowRadius: 2.62,
    elevation: 4,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.37,
    shadowRadius: 7.49,
    elevation: 12,
  },
} as const;

/**
 * 布局常量
 */
export const layout = {
  // 容器最大宽度
  maxWidth: 1200,

  // 屏幕边距
  screenPadding: spacing.base,

  // 卡片间距
  cardGap: spacing.md,

  // 列表项高度
  listItemHeight: 56,

  // 头像尺寸
  avatar: {
    xs: 24,
    sm: 32,
    base: 40,
    md: 48,
    lg: 64,
    xl: 80,
  },

  // 按钮高度
  buttonHeight: {
    sm: 32,
    base: 40,
    lg: 48,
  },
} as const;

/**
 * 动画时长
 */
export const duration = {
  fastest: 100,
  fast: 200,
  base: 300,
  slow: 500,
  slowest: 800,
} as const;

/**
 * Z-index 层级
 */
export const zIndex = {
  base: 0,
  dropdown: 100,
  modal: 200,
  toast: 300,
  tooltip: 400,
} as const;

/**
 * 创建主题对象
 */
export const createTheme = (colors: typeof lightColors | typeof darkColors) => ({
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
  layout,
  duration,
  zIndex,
  dark: colors === darkColors,
});

/**
 * 预定义主题
 */
export const lightTheme = createTheme(lightColors);
export const darkTheme = createTheme(darkColors);

/**
 * 默认导出浅色主题（向后兼容）
 */
export const colors = lightColors;
export const theme = lightTheme;

export type AppTheme = ReturnType<typeof createTheme>;
export type ColorScheme = typeof lightColors | typeof darkColors;

export default lightTheme;
