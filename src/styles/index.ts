/**
 * 样式系统入口
 * 
 * 统一导出所有样式相关模块
 */

export {
  buttonStyles,
  cardStyles,
  combineStyles,
  commonStyles,
  createSpacing,
  dividerStyles,
  layoutStyles,
  spacingStyles,
  textStyles,
} from './commonStyles';
export {
  type AppTheme,
  borderRadius,
  colors,
  darkColors,
  darkTheme,
  duration,
  layout,
  lightColors,
  lightTheme,
  shadows,
  spacing,
  theme,
  typography,
  zIndex,
} from './theme';

// 默认导出主题
export {default} from './theme';
