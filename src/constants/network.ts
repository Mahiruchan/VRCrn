/**
 * 网络相关常量
 * 
 * 定义所有网络、域名、端口等配置
 */

/**
 * VRChat 域名配置
 */
export const VRCHAT_DOMAINS = {
  /** API域名 */
  API: 'api.vrchat.cloud',
  
  /** Pipeline域名 */
  PIPELINE: 'pipeline.vrchat.cloud',
  
  /** 通配符域名（用于Cookie） */
  WILDCARD: '.vrchat.cloud',
  
  /** WebSocket地址 */
  WEBSOCKET: 'wss://pipeline.vrchat.cloud',
} as const;

/**
 * API 端点基础路径
 */
export const API_BASE_URLS = {
  /** 主API */
  MAIN: 'https://api.vrchat.cloud/api/1',
  
  /** Pipeline API */
  PIPELINE: 'https://pipeline.vrchat.cloud',
} as const;

/**
 * Cookie 配置
 */
export const COOKIE_CONFIG = {
  /** 默认路径 */
  DEFAULT_PATH: '/',
  
  /** 默认过期时间（1年，毫秒） */
  DEFAULT_EXPIRES: 365 * 24 * 60 * 60 * 1000,
  
  /** Auth Cookie前缀 */
  AUTH_PREFIX: 'authcookie_',
  
  /** 2FA Cookie前缀 */
  TWO_FACTOR_PREFIX: 'twoFactorAuth_',
} as const;

/**
 * UDP/OSC 配置
 */
export const OSC_CONFIG = {
  /** 默认绑定主机 */
  DEFAULT_BIND_HOST: '0.0.0.0',
  
  /** 默认OSC端口 */
  DEFAULT_PORT: 9000,
  
  /** 默认目标IP */
  DEFAULT_TARGET_IP: '127.0.0.1',
  
  /** OSC消息最大长度（字节） */
  MAX_MESSAGE_LENGTH: 1024,
} as const;

/**
 * HTTP 请求配置
 */
export const HTTP_CONFIG = {
  /** User-Agent */
  USER_AGENT: 'VRCrn/1.0.0',
  
  /** 请求超时（毫秒） */
  DEFAULT_TIMEOUT: 30000,
  
  /** 重试次数 */
  MAX_RETRIES: 3,
  
  /** 重试延迟基数（毫秒） */
  RETRY_DELAY_BASE: 1000,
} as const;

/**
 * 速率限制配置
 */
export const RATE_LIMIT = {
  /** 最大并发请求数 */
  MAX_CONCURRENT_REQUESTS: 5,
  
  /** 请求间隔（毫秒） */
  REQUEST_INTERVAL: 100,
  
  /** 速率限制重置时间（毫秒） */
  RESET_TIME: 60000,
} as const;

/**
 * WebSocket 配置
 */
export const WEBSOCKET_CONFIG = {
  /** 最大重连次数 */
  MAX_RECONNECT_ATTEMPTS: 10,
  
  /** 心跳消息 */
  HEARTBEAT_MESSAGE: 'ping',
  
  /** 协议版本 */
  PROTOCOL_VERSION: '1.0',
} as const;

/**
 * 网络状态
 */
export enum NetworkStatus {
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  RECONNECTING = 'reconnecting',
  ERROR = 'error',
}

/**
 * HTTP 状态码
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;
