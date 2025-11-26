/**
 * 字符串预览和截断长度常量
 * 
 * 用于日志记录和UI显示时的字符串截断
 */

/**
 * 日志预览长度
 */
export const LOG_PREVIEW_LENGTHS = {
  /** Token预览长度 */
  TOKEN: 40,
  
  /** Cookie值预览长度 */
  COOKIE: 30,
  
  /** HTTP Header预览长度 */
  HEADER: 100,
  
  /** URL预览长度 */
  URL: 70,
  
  /** 个人简介预览长度 */
  BIO: 30,
  
  /** 消息预览长度 */
  MESSAGE: 50,
  
  /** 通用短文本预览 */
  SHORT: 20,
  
  /** 头像URL预览长度 */
  AVATAR_URL: 80,
} as const;

/**
 * UI 显示截断长度
 */
export const UI_TRUNCATE_LENGTHS = {
  /** 好友位置显示长度 */
  FRIEND_LOCATION: 30,
  
  /** 个人简介Feed显示长度 */
  FEED_BIO: 50,
  
  /** 世界名称显示长度 */
  WORLD_NAME: 40,
  
  /** 用户名显示长度 */
  USERNAME: 20,
  
  /** 通知消息显示长度 */
  NOTIFICATION_MESSAGE: 100,
} as const;

/**
 * 创建预览字符串的工具函数
 * 
 * @param text - 原始文本
 * @param maxLength - 最大长度
 * @param suffix - 截断后缀（默认为 '...'）
 * @returns 预览字符串
 */
export function createPreview(
  text: string,
  maxLength: number,
  suffix: string = '...',
): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}${suffix}`;
}

/**
 * 创建敏感信息的遮蔽预览
 * 
 * @param text - 原始文本
 * @param visibleStart - 可见的开头字符数
 * @param visibleEnd - 可见的结尾字符数
 * @returns 遮蔽后的预览字符串
 */
export function createMaskedPreview(
  text: string,
  visibleStart: number = 4,
  visibleEnd: number = 4,
): string {
  if (!text) return '';
  if (text.length <= visibleStart + visibleEnd) {
    return '*'.repeat(text.length);
  }
  
  const start = text.substring(0, visibleStart);
  const end = text.substring(text.length - visibleEnd);
  const masked = '*'.repeat(text.length - visibleStart - visibleEnd);
  
  return `${start}${masked}${end}`;
}
