import {getConfig} from '@/api/auth';
import {POLL_INTERVALS} from '@/constants/timeout';
import {useFriendStore} from '@/store/friend';
import {logger} from '@/utils/logger';

import {websocketService} from './websocket';

const MODULE = 'ConfigService';

export class ConfigService {
  private timer: ReturnType<typeof setInterval> | null = null;
  private isRunning = false;

  async start() {
    if (this.isRunning) return;
    this.isRunning = true;
    
    logger.info(MODULE, 'Starting services');
    
    // 启动配置定时器
    this.fetchConfig();
    this.timer = setInterval(() => this.fetchConfig(), POLL_INTERVALS.CONFIG_FETCH);
    
    // 加载好友列表（WebSocket 需要好友数据）
    await this.loadFriends();
    
    // 启动 WebSocket 连接
    this.startWebSocket();
  }

  stop() {
    logger.info(MODULE, 'Stopping services');
    
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    
    // 断开 WebSocket
    websocketService.disconnect();
    
    this.isRunning = false;
  }

  private async loadFriends() {
    try {
      logger.info(MODULE, 'Loading friends');
      const {fetchFriends} = useFriendStore.getState();
      await fetchFriends({n: 100, offset: 0});
      logger.info(MODULE, 'Friends loaded');
    } catch (error) {
      logger.error(MODULE, 'Failed to load friends', error);
    }
  }

  private async startWebSocket() {
    try {
      logger.info(MODULE, 'Starting WebSocket');
      await websocketService.connect();
    } catch (error) {
      logger.error(MODULE, 'Failed to start WebSocket', error);
    }
  }

  private async fetchConfig() {
    try {
      await getConfig();
    } catch (error) {
      logger.error(MODULE, 'Failed to fetch config', error);
    }
  }
}

export const configService = new ConfigService();
