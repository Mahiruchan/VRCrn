/**
 * 通用样式工具
 * 
 * 提供常用的样式组合，避免在组件中重复定义
 */

import type {TextStyle, ViewStyle} from 'react-native';
import {StyleSheet} from 'react-native';

import {borderRadius, colors, shadows, spacing, typography} from './theme';

/**
 * 布局相关样式
 */
export const layoutStyles = StyleSheet.create({
  // Flex 布局
  flex1: {
    flex: 1,
  },
  flexRow: {
    flexDirection: 'row',
  },
  flexColumn: {
    flexDirection: 'column',
  },
  flexCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  flexBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flexStart: {
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  flexEnd: {
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  flexWrap: {
    flexWrap: 'wrap',
  },

  // 容器
  container: {
    flex: 1,
    padding: spacing.base,
  },
  containerNoPadding: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
});

/**
 * 间距相关样式
 */
export const spacingStyles = StyleSheet.create({
  // Margin
  mt4: {marginTop: spacing.xs},
  mt8: {marginTop: spacing.sm},
  mt12: {marginTop: spacing.md},
  mt16: {marginTop: spacing.base},
  mt20: {marginTop: spacing.lg},
  mt24: {marginTop: spacing.xl},

  mb4: {marginBottom: spacing.xs},
  mb8: {marginBottom: spacing.sm},
  mb12: {marginBottom: spacing.md},
  mb16: {marginBottom: spacing.base},
  mb20: {marginBottom: spacing.lg},
  mb24: {marginBottom: spacing.xl},

  ml4: {marginLeft: spacing.xs},
  ml8: {marginLeft: spacing.sm},
  ml12: {marginLeft: spacing.md},
  ml16: {marginLeft: spacing.base},

  mr4: {marginRight: spacing.xs},
  mr8: {marginRight: spacing.sm},
  mr12: {marginRight: spacing.md},
  mr16: {marginRight: spacing.base},

  mv8: {marginVertical: spacing.sm},
  mv12: {marginVertical: spacing.md},
  mv16: {marginVertical: spacing.base},

  mh8: {marginHorizontal: spacing.sm},
  mh12: {marginHorizontal: spacing.md},
  mh16: {marginHorizontal: spacing.base},

  // Padding
  p8: {padding: spacing.sm},
  p12: {padding: spacing.md},
  p16: {padding: spacing.base},
  p20: {padding: spacing.lg},
  p24: {padding: spacing.xl},

  pv8: {paddingVertical: spacing.sm},
  pv12: {paddingVertical: spacing.md},
  pv16: {paddingVertical: spacing.base},

  ph8: {paddingHorizontal: spacing.sm},
  ph12: {paddingHorizontal: spacing.md},
  ph16: {paddingHorizontal: spacing.base},
});

/**
 * 文本相关样式
 */
export const textStyles = StyleSheet.create({
  // 颜色
  textPrimary: {
    color: colors.text.primary,
  },
  textSecondary: {
    color: colors.text.secondary,
  },
  textDisabled: {
    color: colors.text.disabled,
  },
  textError: {
    color: colors.error,
  },
  textSuccess: {
    color: colors.success,
  },
  textWarning: {
    color: colors.warning,
  },

  // 大小
  textXs: {
    fontSize: typography.fontSize.xs,
  },
  textSm: {
    fontSize: typography.fontSize.sm,
  },
  textBase: {
    fontSize: typography.fontSize.base,
  },
  textMd: {
    fontSize: typography.fontSize.md,
  },
  textLg: {
    fontSize: typography.fontSize.lg,
  },
  textXl: {
    fontSize: typography.fontSize.xl,
  },

  // 粗细
  textLight: {
    fontWeight: typography.fontWeight.light,
  },
  textRegular: {
    fontWeight: typography.fontWeight.regular,
  },
  textMedium: {
    fontWeight: typography.fontWeight.medium,
  },
  textSemibold: {
    fontWeight: typography.fontWeight.semibold,
  },
  textBold: {
    fontWeight: typography.fontWeight.bold,
  },

  // 对齐
  textCenter: {
    textAlign: 'center',
  },
  textLeft: {
    textAlign: 'left',
  },
  textRight: {
    textAlign: 'right',
  },
});

/**
 * 卡片和容器样式
 */
export const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.base,
    padding: spacing.base,
    ...shadows.base,
  },
  cardSm: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
    ...shadows.sm,
  },
  cardLg: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    ...shadows.md,
  },
});

/**
 * 分隔线样式
 */
export const dividerStyles = StyleSheet.create({
  divider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  dividerVertical: {
    width: 1,
    backgroundColor: colors.divider,
  },
  dividerThick: {
    height: 2,
    backgroundColor: colors.divider,
  },
});

/**
 * 按钮样式辅助
 */
export const buttonStyles = StyleSheet.create({
  buttonBase: {
    borderRadius: borderRadius.base,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSm: {
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLg: {
    borderRadius: borderRadius.md,
    paddingVertical: spacing.base,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/**
 * 工具函数：合并多个样式
 */
export const combineStyles = <T extends ViewStyle | TextStyle>(
  ...styles: (T | undefined | false | null)[]
): T => {
  return Object.assign({}, ...styles.filter(Boolean)) as T;
};

/**
 * 工具函数：创建间距样式
 */
export const createSpacing = {
  mt: (value: number): ViewStyle => ({marginTop: value}),
  mb: (value: number): ViewStyle => ({marginBottom: value}),
  ml: (value: number): ViewStyle => ({marginLeft: value}),
  mr: (value: number): ViewStyle => ({marginRight: value}),
  mv: (value: number): ViewStyle => ({marginVertical: value}),
  mh: (value: number): ViewStyle => ({marginHorizontal: value}),
  pt: (value: number): ViewStyle => ({paddingTop: value}),
  pb: (value: number): ViewStyle => ({paddingBottom: value}),
  pl: (value: number): ViewStyle => ({paddingLeft: value}),
  pr: (value: number): ViewStyle => ({paddingRight: value}),
  pv: (value: number): ViewStyle => ({paddingVertical: value}),
  ph: (value: number): ViewStyle => ({paddingHorizontal: value}),
};

/**
 * 导出所有样式
 */
export const commonStyles = {
  ...layoutStyles,
  ...spacingStyles,
  ...textStyles,
  ...cardStyles,
  ...dividerStyles,
  ...buttonStyles,
};

export default commonStyles;
