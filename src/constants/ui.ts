/**
 * UI 相关常量
 * 
 * 定义所有UI相关的魔法数字
 */

/**
 * 手势阈值
 */
export const GESTURE_THRESHOLDS = {
  /** 向上滑动关闭阈值（px） */
  SWIPE_UP_DISMISS: -30,
  
  /** 向下滑动刷新阈值（px） */
  SWIPE_DOWN_REFRESH: 80,
  
  /** 横向滑动阈值（px） */
  SWIPE_HORIZONTAL: 50,
  
  /** 滑动速度阈值（px/ms） */
  SWIPE_VELOCITY: 0.5,
  
  /** 长按移动阈值（px） */
  LONG_PRESS_MOVE_THRESHOLD: 10,
} as const;

/**
 * 动画时长（毫秒）
 */
export const ANIMATION_DURATION = {
  /** Toast消失动画 */
  TOAST_DISMISS: 180,
  
  /** Toast滑出动画 */
  TOAST_SLIDE_OUT: 200,
  
  /** 页面转场 */
  PAGE_TRANSITION: 300,
  
  /** 短动画 */
  SHORT: 150,
  
  /** 标准动画 */
  STANDARD: 250,
  
  /** 长动画 */
  LONG: 400,
  
  /** 淡入淡出 */
  FADE: 200,
} as const;

/**
 * 动画目标值
 */
export const ANIMATION_TARGET = {
  /** Toast完全滑出屏幕 */
  TOAST_SLIDE_OUT_Y: -200,
  
  /** 完全透明 */
  FADE_OUT: 0,
  
  /** 完全不透明 */
  FADE_IN: 1,
  
  /** 缩小到消失 */
  SCALE_OUT: 0,
  
  /** 正常大小 */
  SCALE_NORMAL: 1,
} as const;

/**
 * 震动模式（毫秒数组）
 * 格式：[延迟, 震动, 暂停, 震动, ...]
 */
export const VIBRATION_PATTERNS = {
  /** 通知震动：短-长-短-长 */
  NOTIFICATION: [100, 300, 200, 300],
  
  /** 短震动 */
  SHORT: [0, 100],
  
  /** 长震动 */
  LONG: [0, 500],
  
  /** 双击震动 */
  DOUBLE_TAP: [0, 50, 100, 50],
  
  /** 错误震动 */
  ERROR: [0, 200, 100, 200, 100, 200],
} as const;

/**
 * 不透明度值
 */
export const OPACITY = {
  /** 完全透明 */
  TRANSPARENT: 0,
  
  /** 几乎透明 */
  BARELY_VISIBLE: 0.1,
  
  /** 禁用状态 */
  DISABLED: 0.4,
  
  /** 半透明 */
  SEMI: 0.5,
  
  /** 次要内容 */
  SECONDARY: 0.6,
  
  /** 主要内容 */
  PRIMARY: 0.87,
  
  /** 完全不透明 */
  OPAQUE: 1,
} as const;

/**
 * Z-Index 层级（扩展theme中的定义）
 */
export const Z_INDEX = {
  /** 背景层 */
  BACKGROUND: -1,
  
  /** 基础层 */
  BASE: 0,
  
  /** 卡片层 */
  CARD: 10,
  
  /** 下拉菜单 */
  DROPDOWN: 100,
  
  /** 抽屉 */
  DRAWER: 150,
  
  /** 模态框 */
  MODAL: 200,
  
  /** Toast通知 */
  TOAST: 300,
  
  /** 工具提示 */
  TOOLTIP: 400,
  
  /** 加载指示器 */
  LOADING: 500,
} as const;

/**
 * 触摸反馈延迟（毫秒）
 */
export const TOUCH_FEEDBACK = {
  /** 触摸反馈延迟 */
  DELAY: 0,
  
  /** 长按延迟 */
  LONG_PRESS: 500,
  
  /** 双击间隔 */
  DOUBLE_TAP_INTERVAL: 300,
} as const;

/**
 * 列表滚动性能参数：用于控制虚拟化窗口、初始渲染数量与批次更新频率，以降低长列表的渲染开销
 */
export const SCROLL_OPTIMIZATION = {
  /** 虚拟化窗口大小 */
  WINDOW_SIZE: 10,
  
  /** 初始渲染数量 */
  INITIAL_NUM_TO_RENDER: 15,
  
  /** 最大渲染批次大小 */
  MAX_TO_RENDER_PER_BATCH: 10,
  
  /** 更新频率（毫秒） */
  UPDATE_CELLS_BATCH_PERIOD: 50,
} as const;
