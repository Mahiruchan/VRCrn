/**
 * Cookie 同步工具
 * 将 api.vrchat.cloud 的 cookies 同步到 pipeline.vrchat.cloud
 */

import CookieManager from '@react-native-cookies/cookies';

import {logger} from './logger';

const MODULE = 'CookieSync';

export async function syncCookiesToPipeline() {
  try {
    logger.info(MODULE, 'Syncing cookies from API to Pipeline');
    
    // 获取 api.vrchat.cloud 的所有 cookies
    const apiCookies = await CookieManager.get('https://api.vrchat.cloud');
    logger.debug(MODULE, 'Found cookies on api.vrchat.cloud', {count: Object.keys(apiCookies).length});
    
    // 将每个 cookie 复制到 pipeline.vrchat.cloud
    for (const [name, cookie] of Object.entries(apiCookies)) {
      const cookieConfig = {
        name,
        value: cookie.value,
        domain: '.vrchat.cloud', // 使用通配符域名
        path: cookie.path || '/',
        expires: cookie.expires || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      };
      
      await CookieManager.set('https://pipeline.vrchat.cloud', cookieConfig);
      logger.debug(MODULE, 'Synced cookie', {name});
    }
    
    // 验证同步结果
    const pipelineCookies = await CookieManager.get('https://pipeline.vrchat.cloud');
    logger.info(MODULE, 'Pipeline cookies updated', {count: Object.keys(pipelineCookies).length});
    
    return true;
  } catch (error) {
    logger.error(MODULE, 'Failed to sync cookies', error);
    return false;
  }
}
