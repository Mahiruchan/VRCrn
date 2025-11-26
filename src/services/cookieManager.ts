/**
 * React Native Cookie 管理器
 * 
 * 由于 React Native 的 axios 无法访问 HTTP-only cookies，
 * 我们需要手动管理 cookies
 */

import {StorageManager} from '@/services/storage';
import {logger} from '@/utils/logger';

const MODULE = 'CookieManager';
const storage = StorageManager.getInstance('cookies');

interface Cookie {
  name: string;
  value: string;
  domain?: string;
  path?: string;
  expires?: number;
}

export class CookieManagerService {
  private static instance: CookieManagerService;
  private cookies: Map<string, Cookie> = new Map();

  private constructor() {
    this.loadFromStorage();
  }

  /**
   * 获取 CookieManager 单例
   */
  static getInstance(): CookieManagerService {
    if (!CookieManagerService.instance) {
      CookieManagerService.instance = new CookieManagerService();
    }
    return CookieManagerService.instance;
  }

  /**
   * 从持久化存储加载 cookies
   */
  private loadFromStorage(): void {
    try {
      const stored = storage.getString('cookies');
      if (stored) {
        const cookiesArray = JSON.parse(stored) as Cookie[];
        cookiesArray.forEach(cookie => {
          // 检查是否过期
          if (!cookie.expires || cookie.expires > Date.now()) {
            this.cookies.set(cookie.name, cookie);
          }
        });
        logger.info(MODULE, `Loaded ${this.cookies.size} cookies from storage`);
      }
    } catch (error) {
      logger.error(MODULE, 'Failed to load cookies', error);
    }
  }

  /**
   * 保存 cookies 到持久化存储
   */
  private saveToStorage(): void {
    try {
      const cookiesArray = Array.from(this.cookies.values());
      storage.set('cookies', JSON.stringify(cookiesArray));
      logger.debug(MODULE, `Saved ${cookiesArray.length} cookies to storage`);
    } catch (error) {
      logger.error(MODULE, 'Failed to save cookies', error);
    }
  }

  /**
   * 设置 cookie
   */
  setCookie(
    name: string,
    value: string,
    options?: {
      domain?: string;
      path?: string;
      maxAge?: number;
    },
  ): void {
    const cookie: Cookie = {
      name,
      value,
      domain: options?.domain || 'api.vrchat.cloud',
      path: options?.path || '/',
      expires: options?.maxAge
        ? Date.now() + options.maxAge * 1000
        : undefined,
    };

    this.cookies.set(name, cookie);
    this.saveToStorage();
    logger.debug(
      MODULE,
      `Set cookie: ${name}`,
      value.substring(0, 20) + '...',
    );
  }

  /**
   * 获取 cookie
   */
  getCookie(name: string): string | null {
    const cookie = this.cookies.get(name);
    if (!cookie) {
      return null;
    }

    // 检查是否过期
    if (cookie.expires && cookie.expires < Date.now()) {
      this.cookies.delete(name);
      this.saveToStorage();
      logger.debug(MODULE, `Cookie expired: ${name}`);
      return null;
    }

    return cookie.value;
  }

  /**
   * 获取所有 cookies
   */
  getAllCookies(): Cookie[] {
    return Array.from(this.cookies.values());
  }

  /**
   * 删除 cookie
   */
  deleteCookie(name: string): void {
    this.cookies.delete(name);
    this.saveToStorage();
    logger.debug(MODULE, `Deleted cookie: ${name}`);
  }

  /**
   * 清除所有 cookies
   */
  clearAll(): void {
    this.cookies.clear();
    this.saveToStorage();
    logger.info(MODULE, 'Cleared all cookies');
  }

  /**
   * 解析 Set-Cookie 响应头
   * 注意：React Native 的 axios 通常无法访问 Set-Cookie 头，
   * 这个方法主要用于从其他来源解析 cookie 字符串
   */
  parseSetCookie(setCookieHeader: string): void {
    try {
      const parts = setCookieHeader.split(';');
      const [nameValue, ...attributes] = parts;
      const [name, value] = nameValue.split('=').map(s => s.trim());

      if (!name || !value) {
        logger.warn(MODULE, 'Invalid Set-Cookie header');
        return;
      }

      const options: {domain?: string; path?: string; maxAge?: number} = {};

      for (const attr of attributes) {
        const [key, val] = attr.split('=').map(s => s.trim());
        const lowerKey = key.toLowerCase();

        if (lowerKey === 'domain') {
          options.domain = val;
        } else if (lowerKey === 'path') {
          options.path = val;
        } else if (lowerKey === 'max-age') {
          options.maxAge = parseInt(val, 10);
        }
      }

      this.setCookie(name, value, options);
    } catch (error) {
      logger.error(MODULE, 'Failed to parse Set-Cookie', error);
    }
  }

  /**
   * 生成 Cookie 请求头的值
   */
  getCookieHeader(): string {
    const cookies = this.getAllCookies()
      .filter(cookie => !cookie.expires || cookie.expires > Date.now())
      .map(cookie => `${cookie.name}=${cookie.value}`)
      .join('; ');

    return cookies;
  }

  /**
   * 解析 Cookie 字符串
   */
  parseCookies(cookieString: string): Record<string, string> {
    const result: Record<string, string> = {};

    try {
      const pairs = cookieString.split(';');
      for (const pair of pairs) {
        const [name, value] = pair.split('=').map(s => s.trim());
        if (name && value) {
          result[name] = value;
        }
      }
    } catch (error) {
      logger.error(MODULE, 'Failed to parse cookie string', error);
    }

    return result;
  }

  /**
   * 批量设置 cookies
   */
  setCookies(cookies: Record<string, string>): void {
    for (const [name, value] of Object.entries(cookies)) {
      this.setCookie(name, value);
    }
  }

  /**
   * 同步 cookies（用于与其他服务同步）
   */
  syncCookies(cookies: Record<string, string>): void {
    logger.info(MODULE, `Syncing ${Object.keys(cookies).length} cookies`);
    this.setCookies(cookies);
  }
}

// 导出单例实例
export const cookieManager = CookieManagerService.getInstance();

// 导出类型
export type {Cookie};

// 默认导出
// export default CookieManagerService;
