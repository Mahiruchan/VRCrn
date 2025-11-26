/**
 * 超时和延迟常量
 * 
 * 统一管理所有时间相关的常量
 */

/**
 * API 请求超时配置（毫秒）
 */
export const API_TIMEOUTS = {
  /** 标准API请求超时 - 30秒 */
  STANDARD: 30 * 1000,
  
  /** 长时间操作超时 - 60秒 */
  LONG_OPERATION: 60 * 1000,
  
  /** 快速操作超时 - 10秒 */
  QUICK_OPERATION: 10 * 1000,
} as const;

/**
 * 网络重试和清理配置（毫秒）
 */
export const NETWORK_TIMEOUTS = {
  /** 失败请求记录清理时间 - 15分钟 */
  FAILED_REQUEST_CLEANUP: 15 * 60 * 1000,
  
  /** 速率限制记录清理时间 - 10分钟 */
  RATE_LIMIT_CLEANUP: 10 * 60 * 1000,
  
  /** 连接重试延迟 - 3秒 */
  RETRY_DELAY: 3 * 1000,
} as const;

/**
 * WebSocket 配置（毫秒）
 */
export const WEBSOCKET_TIMEOUTS = {
  /** WebSocket连接超时 - 10秒 */
  CONNECT_TIMEOUT: 10 * 1000,
  
  /** 重连延迟 - 5秒 */
  RECONNECT_DELAY: 5 * 1000,
  
  /** 最大重连延迟 - 30秒 */
  MAX_RECONNECT_DELAY: 30 * 1000,
  
  /** 心跳间隔 - 30秒 */
  HEARTBEAT_INTERVAL: 30 * 1000,
  
  /** 快速重连时间窗口 - 1分钟 */
  QUICK_RECONNECT_WINDOW: 60 * 1000,
} as const;

/**
 * 配置和轮询间隔（毫秒）
 */
export const POLL_INTERVALS = {
  /** Config配置获取间隔 - 1分钟 */
  CONFIG_FETCH: 60 * 1000,
  
  /** 好友列表刷新间隔 - 5分钟 */
  FRIENDS_REFRESH: 5 * 60 * 1000,
  
  /** 通知轮询间隔 - 30秒 */
  NOTIFICATIONS_POLL: 30 * 1000,
} as const;

/**
 * UI 相关延迟（毫秒）
 */
export const UI_DELAYS = {
  /** Toast自动消失延迟 - 3秒 */
  TOAST_AUTO_DISMISS: 3 * 1000,
  
  /** 防抖延迟 - 300ms */
  DEBOUNCE: 300,
  
  /** 节流延迟 - 1秒 */
  THROTTLE: 1000,
  
  /** 长按触发时间 - 500ms */
  LONG_PRESS: 500,
} as const;

/**
 * 缓存过期时间（毫秒）
 */
export const CACHE_TIMEOUTS = {
  /** 世界信息缓存 - 5分钟 */
  WORLD_DATA: 5 * 60 * 1000,
  
  /** 用户信息缓存 - 10分钟 */
  USER_DATA: 10 * 60 * 1000,
  
  /** Feed缓存 - 30分钟 */
  FEED_DATA: 30 * 60 * 1000,
} as const;
