import CookieManager from '@react-native-cookies/cookies';

import i18n from '@/i18n';
import {api} from '@/services/api';
import {cookieManager} from '@/services/cookieManager';
import type {AuthResult} from '@/types/api';
import {AuthState, VRCApiError} from '@/types/api';
import {logger} from '@/utils/logger';

const MODULE = 'Auth';

export type TwoFactorMethod = 'otp' | 'totp' | 'emailotp';

export async function getConfig() {
  const res = await api.get('/config');
  return res.data;
}

export const getAuthToken = async (): Promise<string | null> => {
  try {
    const response = await api.get('/auth');
    const tokenName = response.data.token;

    if (!tokenName) {
      logger.warn(MODULE, '/auth returned empty token');
      return null;
    }

    logger.info(MODULE, `Got auth token name: ${tokenName}`);

    // 直接返回 token 名称（cookie 名称）
    // WebSocket 和 HTTP 请求会自动使用 native CookieManager 中的 cookie
    // 不需要验证 cookieManager 中是否存在，因为：
    // 1. 登录时已写入 native CookieManager
    // 2. HTTP 客户端会自动从 native 读取并发送
    return tokenName;
  } catch (error) {
    logger.error(MODULE, 'Failed to get token', error);
    return null;
  }
};

/**
 * 同步认证 Cookies（带重试）
 * 目标：
 * - /auth 返回 token 为 cookie 名称（如 authcookie_xxx）
 * - 我们需要从 native CookieManager 中读取该名称对应的实际值
 * - 清理错误的 'auth' -> 'authcookie_xxx' 名称映射，避免污染
 */
export async function syncAuthCookiesWithRetry(
  maxRetries = 15,
  delayMs = 500,
): Promise<boolean> {
  const baseUrl = 'https://api.vrchat.cloud';
  try {
    const res = await api.get('/auth');
    const cookieName: string | undefined = res?.data?.token;
    if (!cookieName) {
      logger.warn(MODULE, 'syncAuthCookies: /auth returned empty token');
      return false;
    }
    logger.info(MODULE, `syncAuthCookies: cookie name = ${cookieName}`);

    // 重试读取真实值
    for (let i = 0; i < maxRetries; i++) {
      try {
        const cookies = await CookieManager.get(baseUrl);
        const found = cookies[cookieName];
        const value = found?.value;

        if (value && value.length > 10 && !value.startsWith('authcookie_')) {
          logger.info(MODULE, 'Found real cookie value', {
            length: value.length,
            attempt: i + 1,
          });

          // 清理错误的 'auth' 映射（如果其值像 'authcookie_xxx'）
          const wrong = cookies.auth;
          if (wrong?.value?.startsWith('authcookie_')) {
            try {
              cookieManager.deleteCookie('auth');
              logger.debug(MODULE, 'Removed wrong cookie mapping: auth');
            } catch {}
          }

          // 把真实值写入本地 cookieManager，名称使用真实的 cookieName
          cookieManager.setCookie(cookieName, value, {
            domain: 'api.vrchat.cloud',
            path: '/',
            maxAge: 365 * 24 * 60 * 60,
          });

          return true;
        }

        logger.debug(MODULE, `Cookie not ready, retry ${i + 1}/${maxRetries}`);
      } catch (cookieError) {
        logger.warn(
          MODULE,
          `Failed to read cookies on attempt ${i + 1}`,
          cookieError,
        );
      }

      // 未找到，稍等再试（使用指数退避）
      const backoffDelay = Math.min(delayMs * Math.pow(1.5, i), 3000);
      await new Promise<void>(resolve =>
        setTimeout(() => resolve(), backoffDelay),
      );
    }

    logger.error(MODULE, 'Failed to resolve real cookie value after retries');
    return false;
  } catch (err) {
    logger.error(MODULE, 'syncAuthCookies error', err);
    return false;
  }
}

export async function loginBasic(
  username: string,
  password: string,
): Promise<AuthResult> {
  try {
    logger.info(MODULE, `Login attempt for: ${username}`);

    // Use axios built-in auth to set Basic Authorization header
    const res = await api.get('/auth/user', {
      auth: {username, password},
    });

    logger.debug(MODULE, 'Response headers', res.headers);
    logger.debug(MODULE, 'Set-Cookie header', res.headers['set-cookie']);

    // **关键修改**：直接从响应头中提取并保存 auth cookie
    // 不依赖 native CookieManager 的异步同步
    const setCookieHeader = res.headers['set-cookie'];
    if (setCookieHeader) {
      const cookies = Array.isArray(setCookieHeader)
        ? setCookieHeader
        : [setCookieHeader];

      for (const cookieStr of cookies) {
        const parts = cookieStr.split(';');
        const [nameValue] = parts;
        const [name, value] = nameValue?.split('=').map(s => s.trim()) || [];

        // 保存 authcookie_* 类型的 cookie
        if (name && value && name.startsWith('authcookie_')) {
          logger.info(MODULE, `Found auth cookie in response: ${name}`);
          cookieManager.setCookie(name, value, {
            domain: 'api.vrchat.cloud',
            path: '/',
            maxAge: 365 * 24 * 60 * 60,
          });

          // 双栈会话设置：写入 Cookie 至 RN 原生层（CookieManager），使针对 api.vrchat.cloud 与 pipeline.vrchat.cloud 的原生网络请求共享鉴权上下文
          try {
            await CookieManager.set('https://api.vrchat.cloud', {
              name,
              value,
              domain: '.vrchat.cloud',
              path: '/',
              expires: new Date(
                Date.now() + 365 * 24 * 60 * 60 * 1000,
              ).toISOString(),
            });
            await CookieManager.set('https://pipeline.vrchat.cloud', {
              name,
              value,
              domain: '.vrchat.cloud',
              path: '/',
              expires: new Date(
                Date.now() + 365 * 24 * 60 * 60 * 1000,
              ).toISOString(),
            });
            logger.info(MODULE, 'Auth cookie set successfully');
          } catch (nativeError) {
            logger.warn(
              MODULE,
              'Failed to set native cookie (non-critical)',
              nativeError,
            );
          }
        }
      }
    }

    // Check if 2FA is required
    const data = res.data;
    if (data.requiresTwoFactorAuth && data.requiresTwoFactorAuth.length > 0) {
      logger.info(MODULE, '2FA required', {
        methods: data.requiresTwoFactorAuth,
      });
      return {
        state: AuthState.NEED_2FA,
        requiresTwoFactorAuth: data.requiresTwoFactorAuth,
      };
    }

    logger.info(MODULE, 'Login successful');
    // 不再需要 syncAuthCookiesWithRetry，因为我们已经直接提取了 cookie

    return {
      state: AuthState.AUTHENTICATED,
    };
  } catch (error) {
    logger.error(MODULE, 'Login error', error);

    if (error instanceof VRCApiError) {
      if (error.isUnauthorized) {
        return {
          state: AuthState.UNAUTHORIZED,
          message: i18n.t('auth.errors.invalidCredentials'),
        };
      } else if (error.isForbidden) {
        return {
          state: AuthState.FORBIDDEN,
          message: i18n.t('auth.errors.accessForbidden'),
        };
      } else if (error.isRateLimited) {
        return {
          state: AuthState.RATE_LIMITED,
          message: i18n.t('auth.errors.rateLimited'),
        };
      }
    }

    return {
      state: AuthState.NETWORK_ERROR,
      message:
        error instanceof Error
          ? error.message
          : i18n.t('auth.errors.unknownError'),
    };
  }
}

export async function verifyTwoFactor(
  method: TwoFactorMethod,
  code: string,
): Promise<AuthResult> {
  try {
    logger.info(MODULE, `Verifying 2FA with method: ${method}`);

    const endpoint = `/auth/twofactorauth/${method}/verify`;
    const res = await api.post(endpoint, {code});

    logger.info(MODULE, '2FA verified');
    logger.debug(MODULE, '2FA Response headers', res.headers);
    logger.debug(MODULE, '2FA Set-Cookie header', res.headers['set-cookie']);

    // **关键修改**：2FA 验证后也直接从响应头中提取并保存 cookie
    const setCookieHeader = res.headers['set-cookie'];
    if (setCookieHeader) {
      const cookies = Array.isArray(setCookieHeader)
        ? setCookieHeader
        : [setCookieHeader];

      for (const cookieStr of cookies) {
        const parts = cookieStr.split(';');
        const [nameValue] = parts;
        const [name, value] = nameValue?.split('=').map(s => s.trim()) || [];

        // 保存 authcookie_* 和 twoFactorAuth_* 类型的 cookie
        if (
          name &&
          value &&
          (name.startsWith('authcookie_') || name.startsWith('twoFactorAuth_'))
        ) {
          logger.info(
            MODULE,
            `Found ${name.startsWith('auth') ? 'auth' : '2FA'} cookie in response: ${name}`,
          );
          cookieManager.setCookie(name, value, {
            domain: 'api.vrchat.cloud',
            path: '/',
            maxAge: 365 * 24 * 60 * 60,
          });

          // 同时设置到 native CookieManager
          try {
            await CookieManager.set('https://api.vrchat.cloud', {
              name,
              value,
              domain: '.vrchat.cloud',
              path: '/',
              expires: new Date(
                Date.now() + 365 * 24 * 60 * 60 * 1000,
              ).toISOString(),
            });
            await CookieManager.set('https://pipeline.vrchat.cloud', {
              name,
              value,
              domain: '.vrchat.cloud',
              path: '/',
              expires: new Date(
                Date.now() + 365 * 24 * 60 * 60 * 1000,
              ).toISOString(),
            });
            logger.info(MODULE, `${name} cookie set successfully`);
          } catch (nativeError) {
            logger.warn(
              MODULE,
              'Failed to set native cookie (non-critical)',
              nativeError,
            );
          }
        }
      }
    }

    // 不再需要 syncAuthCookiesWithRetry

    return {
      state: AuthState.AUTHENTICATED,
    };
  } catch (error) {
    logger.error(MODULE, '2FA verification error', error);

    if (error instanceof VRCApiError) {
      if (error.isUnauthorized) {
        return {
          state: AuthState.UNAUTHORIZED,
          message: i18n.t('auth.errors.invalidVerificationCode'),
        };
      } else if (error.isForbidden) {
        return {
          state: AuthState.FORBIDDEN,
          message: i18n.t('auth.errors.accessForbidden'),
        };
      } else if (error.isRateLimited) {
        return {
          state: AuthState.RATE_LIMITED,
          message: i18n.t('auth.errors.verificationRateLimited'),
        };
      }
    }

    return {
      state: AuthState.NETWORK_ERROR,
      message:
        error instanceof Error
          ? error.message
          : i18n.t('auth.errors.verificationFailed'),
    };
  }
}

export const logout = async (): Promise<void> => {
  try {
    logger.info(MODULE, 'Logging out');

    // 调用 logout API
    await api.put('/logout');

    // 清除本地 cookies
    cookieManager.clearAll();

    // 清除 native cookies
    await CookieManager.clearAll();

    logger.info(MODULE, 'Logout successful');
  } catch (error) {
    logger.error(MODULE, 'Logout error', error);

    // 即使 API 调用失败，也清除本地数据
    cookieManager.clearAll();
    await CookieManager.clearAll();
  }
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/user');
  return response.data;
};
