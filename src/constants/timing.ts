/**
 * 时间常量配置
 *
 * 统一管理应用中所有时间相关的常量
 */

/**
 * API 相关时间常量
 */
export const API_TIMING = {
  // 失败请求的缓存时间（15分钟）
  FAILED_REQUEST_EXPIRY: 15 * 60 * 1000,

  // 缓存清理间隔（1分钟）
  CLEANUP_INTERVAL: 60 * 1000,

  // Rate limit 重置时间
  RATE_LIMIT_RESET: 900000,
} as const;

/**
 * WebSocket 相关时间常量
 */
export const WEBSOCKET_TIMING = {
  // 心跳间隔（30秒）
  HEARTBEAT_INTERVAL: 30 * 1000,

  // 基础重连延迟（5秒）
  RECONNECT_DELAY: 5 * 1000,

  // 最大重连延迟（30秒）
  MAX_RECONNECT_DELAY: 30 * 1000,

  // 最大重连次数
  MAX_RECONNECT_ATTEMPTS: 5,
} as const;

/**
 * 后台服务相关时间常量
 */
export const BACKGROUND_SERVICE_TIMING = {
  // 心跳间隔（30秒）
  HEARTBEAT_INTERVAL: 30 * 1000,

  // 服务重启等待时间（1秒）
  RESTART_WAIT: 1000,
} as const;

/**
 * UI 相关时间常量
 */
export const UI_TIMING = {
  // Toast 默认显示时间（3秒）
  TOAST_DURATION: 3000,

  // 短时 Toast（2秒）
  TOAST_SHORT: 2000,

  // 长时 Toast（5秒）
  TOAST_LONG: 5000,

  // 加载延迟（300ms）
  LOADING_DELAY: 300,

  // 防抖延迟（500ms）
  DEBOUNCE_DELAY: 500,

  // 节流延迟（1秒）
  THROTTLE_DELAY: 1000,
} as const;

/**
 * 缓存相关时间常量
 */
export const CACHE_TIMING = {
  // 用户缓存过期时间（5分钟）
  USER_CACHE_EXPIRY: 5 * 60 * 1000,

  // 世界缓存过期时间（10分钟）
  WORLD_CACHE_EXPIRY: 10 * 60 * 1000,

  // 好友列表刷新间隔（1分钟）
  FRIEND_LIST_REFRESH: 60 * 1000,
} as const;

/**
 * 时间格式化常量
 */
export const TIME_FORMAT = {
  // 日期格式
  DATE: 'yyyy-MM-dd',

  // 时间格式
  TIME: 'HH:mm:ss',

  // 日期时间格式
  DATETIME: 'yyyy-MM-dd HH:mm:ss',

  // 相对时间格式
  RELATIVE: 'relative',
} as const;

/**
 * 所有时间常量的集合
 */
export const timing = {
  api: API_TIMING,
  websocket: WEBSOCKET_TIMING,
  backgroundService: BACKGROUND_SERVICE_TIMING,
  ui: UI_TIMING,
  cache: CACHE_TIMING,
  format: TIME_FORMAT,
} as const;

export type Timing = typeof timing;

export default timing;
