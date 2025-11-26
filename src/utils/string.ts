/**
 * 字符串处理工具函数
 * 
 * 参考VRCX优秀设计：src/shared/utils/base/string.js
 */

/**
 * HTML转义
 * 防止XSS攻击
 */
export function escapeHtml(str: string): string {
  if (!str) return '';
  
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 递归转义对象中的所有字符串
 */
export function escapeHtmlRecursive<T>(obj: T): T {
  if (typeof obj === 'string') {
    // 直接返回转义后的字符串，类型为 T 但运行时为 string
    return escapeHtml(obj) as unknown as T;
  }
  
  if (Array.isArray(obj)) {
    const mapped = (obj as unknown as unknown[]).map(escapeHtmlRecursive);
    return mapped as unknown as T;
  }
  
  if (obj && typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      result[key] = escapeHtmlRecursive(value);
    }
    return result as unknown as T;
  }
  
  return obj;
}

/**
 * 文本转十六进制
 */
export function textToHex(text: string): string {
  if (!text) return '';
  
  return Array.from(text)
    .map(char => char.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('');
}

/**
 * 十六进制转文本
 */
export function hexToText(hex: string): string {
  if (!hex) return '';
  
  const result: string[] = [];
  for (let i = 0; i < hex.length; i += 2) {
    result.push(String.fromCharCode(parseInt(hex.substr(i, 2), 16)));
  }
  return result.join('');
}

/**
 * 数字千分位格式化
 * 1234567 -> "1,234,567"
 */
export function formatNumber(num: number | string): string {
  if (!num && num !== 0) return '0';
  
  const numValue = Number(num);
  if (isNaN(numValue)) return '0';
  
  return numValue.toString().replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1,');
}

/**
 * 本地化字符串匹配（不区分大小写）
 */
export function localeIncludes(
  str: string,
  search: string,
  locale: string = 'en'
): boolean {
  if (!str || !search) return false;
  
  return str.toLocaleLowerCase(locale).includes(search.toLocaleLowerCase(locale));
}

/**
 * 截断字符串并添加省略号
 */
export function truncate(str: string, maxLength: number): string {
  if (!str || str.length <= maxLength) return str;
  
  return str.slice(0, maxLength) + '...';
}

/**
 * 移除字符串中的Emoji
 */
export function removeEmojis(text: string): string {
  if (!text) return '';
  
  return text
    .replace(
      /([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 首字母大写
 */
export function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * 驼峰转下划线
 * camelCase -> camel_case
 */
export function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

/**
 * 下划线转驼峰
 * snake_case -> snakeCase
 */
export function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * 移除更新日志中的链接
 */
export function removeLinks(text: string): string {
  if (!text) return '';
  
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Markdown链接
    .replace(/https?:\/\/[^\s]+/g, '') // 纯URL
    .trim();
}
