import CookieManager from '@react-native-cookies/cookies';

import axios from 'axios';

import {API_TIMING} from '@/constants/timing';
import {useAuthStore} from '@/store/auth';
import {useToastStore} from '@/store/toast';
import {VRCApiError} from '@/types/api';
import {logger} from '@/utils/logger';

import {cookieManager} from './cookieManager';
import {handleApiError} from './errorHandler';
import {StorageManager} from './storage';

const MODULE = 'API';

export const storage = StorageManager.getInstance('default');

const failedRequests = new Map<string, number>();
const rateLimits = new Map<string, number>();

class ApiCacheManager {
  private cleanupTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly CLEANUP_INTERVAL = API_TIMING.CLEANUP_INTERVAL;
  private readonly FAILED_REQUEST_EXPIRY = API_TIMING.FAILED_REQUEST_EXPIRY;

  start() {
    if (this.cleanupTimer) {
      return; // Already running
    }

    this.cleanupTimer = setInterval(() => {
      const now = Date.now();
      for (const [k, v] of failedRequests.entries()) {
        if (now - v > this.FAILED_REQUEST_EXPIRY) {
          failedRequests.delete(k);
        }
      }
      for (const [k, v] of rateLimits.entries()) {
        if (now >= v) {
          rateLimits.delete(k);
        }
      }
      logger.debug(MODULE, 'Cache cleanup completed', {
        failedRequests: failedRequests.size,
        rateLimits: rateLimits.size,
      });
    }, this.CLEANUP_INTERVAL);

    logger.info(MODULE, 'API cache manager started');
  }

  stop() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
      logger.info(MODULE, 'API cache manager stopped');
    }
  }
}

const apiCacheManager = new ApiCacheManager();
apiCacheManager.start();

export const api = axios.create({
  baseURL: 'https://api.vrchat.cloud/api/1',
  withCredentials: true,
  headers: {'User-Agent': 'VRCrn/1.0.0'},
});

api.interceptors.request.use(config => {
  const ep = config.url?.replace(config.baseURL || '', '') || '';

  const cookieHeader = cookieManager.getCookieHeader();
  if (cookieHeader) {
    config.headers.Cookie = cookieHeader;
  }

  if (config.method?.toLowerCase() === 'get') {
    const failedTime = failedRequests.get(ep);
    if (failedTime && Date.now() - failedTime < API_TIMING.FAILED_REQUEST_EXPIRY) {
      logger.warn(MODULE, `Skipping failed request: ${ep}`);
      throw new VRCApiError(-1, 'Blocked', 'Skipping failed request');
    }
    const rateLimitTime = rateLimits.get(ep);
    if (rateLimitTime && Date.now() < rateLimitTime) {
      logger.warn(MODULE, `Rate limited: ${ep}`);
      throw new VRCApiError(429, 'Rate Limited', 'Please wait');
    }
  }
  return config;
});

api.interceptors.response.use(
  async response => {
    const ep =
      response.config.url?.replace(response.config.baseURL || '', '') || '';
    failedRequests.delete(ep);

    // 尝试从响应头中提取 Set-Cookie
    const setCookie = response.headers['set-cookie'];
    if (setCookie) {
      logger.debug(MODULE, 'Set-Cookie header found');
      // 解析并存储到 native CookieManager
      try {
        const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];

        for (const cookieStr of cookies) {
          // 简单解析 cookie 字符串
          const parts = cookieStr.split(';');
          const [nameValue] = parts;
          const [name, value] = nameValue.split('=').map(s => s.trim());

          if (name && value) {
            logger.debug(
              MODULE,
              `Setting cookie: ${name}`,
              value.substring(0, 30) + '...',
            );

            // 将 cookies 设置到 .vrchat.cloud 域名（包括所有子域名）
            const cookieConfig = {
              name,
              value,
              domain: '.vrchat.cloud', // 使用 . 前缀表示包括所有子域名
              path: '/',
              expires: new Date(
                Date.now() + 365 * 24 * 60 * 60 * 1000,
              ).toISOString(),
            };

            // 同时设置到 api.vrchat.cloud 和 pipeline.vrchat.cloud
            // 注意：CookieManager 不支持 wss:// 协议，需要使用 https://
            await CookieManager.set(
              'https://api.vrchat.cloud',
              cookieConfig,
            );
            await CookieManager.set(
              'https://pipeline.vrchat.cloud',
              cookieConfig,
            );

            // 也存储到 cookieManager
            cookieManager.setCookie(name, value, {
              domain: '.vrchat.cloud',
              path: '/',
              maxAge: 365 * 24 * 60 * 60,
            });
          }
        }
      } catch (error) {
        logger.error(MODULE, 'Failed to parse Set-Cookie', error);
      }
    }

    // 同步 cookieManager 中的 cookies 到 native（确保 WebSocket 也能用）
    try {
      const allCookies = cookieManager.getAllCookies();

      for (const cookie of allCookies) {
        const cookieConfig = {
          name: cookie.name,
          value: cookie.value,
          domain: cookie.domain || '.vrchat.cloud',
          path: cookie.path || '/',
          expires: cookie.expires
            ? new Date(cookie.expires).toISOString()
            : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        };

        // 同时设置到 API 和 WebSocket 域名（使用 https:// 不是 wss://）
        await CookieManager.set('https://api.vrchat.cloud', cookieConfig);
        await CookieManager.set('https://pipeline.vrchat.cloud', cookieConfig);
      }
    } catch (error) {
      logger.error(MODULE, 'Cookie sync error', error);
    }

    return response;
  },
  error => {
    const ep =
      error.config?.url?.replace(error.config.baseURL || '', '') || '';
    
    // 使用统一错误处理
    const apiError = handleApiError(error);

    if (error.response) {
      const {status} = error.response;
      if (status === 401) {
        useAuthStore.getState().logout();
        useToastStore.getState().showError('Session expired');
      } else if (status === 429) {
        const resetTime = error.response.headers['x-ratelimit-reset'];
        if (resetTime) {
          rateLimits.set(ep, parseInt(resetTime, 10) * 1000);
        }
        useToastStore.getState().showError('Rate limited');
      } else if (status >= 500) {
        failedRequests.set(ep, Date.now());
      }
    }

    logger.error(MODULE, `Request failed: ${ep}`, {
      code: apiError.code,
      status: apiError.status,
      message: apiError.message,
    });

    return Promise.reject(apiError);
  },
);

/**
 * Cleanup function to stop the cache manager
 * Call this when the app is shutting down or logging out
 */
export const cleanupApiService = () => {
  apiCacheManager.stop();
};

// Removed duplicate re-export to avoid conflicts
// export { api };
