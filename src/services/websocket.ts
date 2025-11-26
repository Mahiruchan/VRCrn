/**
 * VRChat WebSocket 服务
 *
 * 实现与 VRChat Pipeline 的 WebSocket 连接，接收实时更新
 */

import CookieManager from '@react-native-cookies/cookies';

import i18n from '@/i18n';
import {createAvatarFeed, createBioFeed, createFriendFeed, createGPSFeed, createOfflineFeed, createOnlineFeed, createStatusFeed, createUnfriendFeed} from '@/api/feed';
import {WEBSOCKET_TIMEOUTS} from '@/constants/timeout';
import {WEBSOCKET_TIMING} from '@/constants/timing';
import { api } from '@/services/api';
import {useFeedStore} from '@/store/feed';
import {useFriendStore} from '@/store/friend';
import {useNotificationStore} from '@/store/notification';
import type {
  FriendActiveContent,
  FriendAddContent,
  FriendDeleteContent,
  FriendLocationContent,
  FriendOfflineContent,
  FriendOnlineContent,
  FriendUpdateContent,
  NotificationContent,
  WebSocketContent,
} from '@/types/websocket';
import {logger} from '@/utils/logger';
import {syncCookiesToPipeline} from '@/utils/syncCookies';

const MODULE = 'WebSocketService';
const WEBSOCKET_URL = 'wss://pipeline.vrchat.cloud';
const RECONNECT_DELAY = WEBSOCKET_TIMING.RECONNECT_DELAY;
const MAX_RECONNECT_DELAY = WEBSOCKET_TIMING.MAX_RECONNECT_DELAY;
const HEARTBEAT_INTERVAL = WEBSOCKET_TIMEOUTS.HEARTBEAT_INTERVAL;

interface CookieData {
  value: string;
  domain?: string;
  path?: string;
  secure?: boolean;
  httpOnly?: boolean;
}

interface WebSocketError {
  message?: string;
}

interface WebSocketMessageEvent {
  data: string;
}

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isIntentionalDisconnect = false;
  private authToken: string | null = null;

  /**
   * 获取 WebSocket 认证 token
   * VRCX 的实现：直接使用 /auth 返回的 token 作为 URL 参数
   */
  private async getAuthToken(): Promise<string | null> {
    try {
      logger.info(MODULE, 'Fetching auth token from API');
      const response = await api.get('/auth');
      const token = response.data.token;

      if (!token) {
        logger.error(MODULE, 'No token in response');
        return null;
      }

      logger.info(MODULE, 'Got auth token', {tokenPreview: token.substring(0, 40) + '...'});
      return token;
    } catch (error) {
      logger.error(MODULE, 'Failed to get auth token', error);
      return null;
    }
  }

  async connect() {
    if (this.ws?.readyState === WebSocket.OPEN) {
      logger.debug(MODULE, 'Already connected');
      return;
    }

    // 会话上下文同步策略：连接前将 Cookie 同步至 pipeline.vrchat.cloud，确保 WebSocket 握手阶段具备有效鉴权
    await syncCookiesToPipeline();

    // 检查 cookies 是否已同步到 native
    let wsCookies: Record<string, CookieData> = {};
    try {
      const apiCookies = await CookieManager.get('https://api.vrchat.cloud');
      wsCookies = await CookieManager.get('https://pipeline.vrchat.cloud'); // 使用 https:// 不是 wss://

      logger.debug(MODULE, 'Cookies for api.vrchat.cloud', {count: Object.keys(apiCookies).length});
      logger.debug(MODULE, 'Cookies for pipeline.vrchat.cloud', {count: Object.keys(wsCookies).length});

      // 打印关键的认证 cookies
      const authCookieKeys = Object.keys(wsCookies).filter(
        k =>
          k.toLowerCase().includes('auth') || k.toLowerCase().includes('token'),
      );
      logger.debug(MODULE, 'Pipeline auth cookies', {keys: authCookieKeys});

      for (const key of authCookieKeys) {
        const value = wsCookies[key]?.value || '';
        logger.debug(MODULE, `Auth cookie: ${key}`, {valuePreview: value.substring(0, 30) + '...'});
      }
    } catch (error) {
      logger.error(MODULE, 'Failed to check cookies', error);
    }

    // 获取认证 token
    this.authToken = await this.getAuthToken();
    if (!this.authToken) {
      logger.error(MODULE, 'Cannot connect without auth token');
      return;
    }

    this.isIntentionalDisconnect = false;

    try {
      // 构建 Cookie header
      const cookieHeader = Object.entries(wsCookies)
        .map(([name, cookie]: [string, CookieData]) => `${name}=${cookie.value}`)
        .join('; ');

      logger.debug(MODULE, 'Cookie header', {preview: cookieHeader.substring(0, 100) + '...'});

      // 构建 WebSocket URL
      const wsUrl = `${WEBSOCKET_URL}/?auth=${encodeURIComponent(this.authToken)}`;
      logger.info(MODULE, 'Connecting to WebSocket', {urlPreview: wsUrl.substring(0, 70) + '...'});

      // 使用 headers 选项传递 Cookie
      this.ws = new WebSocket(wsUrl, null, {
        headers: {
          Cookie: cookieHeader,
          'User-Agent': 'VRCrn/1.0.0',
        },
      });

      this.ws.onopen = () => {
        logger.info(MODULE, 'Successfully connected');
        this.reconnectAttempts = 0;
        this.startHeartbeat();
      };

      this.ws.onclose = (event) => {
        logger.info(MODULE, 'Connection closed', {code: event.code, reason: event.reason || 'No reason provided'});

        if (event.code === 1006) {
          logger.error(MODULE, 'Abnormal closure - connection failed', {
            possibleReasons: ['Network error', 'Server rejected connection (auth failed)', 'Invalid WebSocket URL']
          });
        }

        // 连接状态处理：当出现 code 1006 且非主动断开时，判定为鉴权失败并触发重连或清理逻辑
        const isAuthFailure =
          event.code === 1006 && !this.isIntentionalDisconnect;

        this.stopHeartbeat();

        if (
          !this.isIntentionalDisconnect &&
          this.reconnectAttempts < this.maxReconnectAttempts
        ) {
          this.reconnectAttempts++;
          const delay = Math.min(
            RECONNECT_DELAY * Math.pow(2, this.reconnectAttempts - 1),
            MAX_RECONNECT_DELAY
          );
          logger.info(MODULE, 'Reconnecting with exponential backoff', {
            delayMs: delay,
            attempt: this.reconnectAttempts,
            maxAttempts: this.maxReconnectAttempts
          });

          this.reconnectTimer = setTimeout(async () => {
            // 如果是认证失败，尝试刷新 token
            if (isAuthFailure && this.reconnectAttempts === 1) {
              logger.info(MODULE, 'Attempting to refresh auth token');
              try {
                // 动态导入避免循环依赖
                const {getAuthToken} = await import('@/api/auth');
                const newToken = await getAuthToken();

                if (newToken && newToken !== this.authToken) {
                  logger.info(MODULE, 'Got new token, reconnecting');
                  this.authToken = newToken;
                } else {
                  logger.warn(MODULE, 'Token refresh failed or same token');
                }
              } catch (error) {
                logger.error(MODULE, 'Token refresh error', error);
              }
            }

            // 使用（可能更新的）token 重连
            this.connect();
          }, delay);
        }
      };

      this.ws.onerror = (error) => {
        const wsError = error as WebSocketError;
        logger.error(MODULE, 'Connection error', {message: wsError.message || 'Unknown error'});
      };

      this.ws.onmessage = (event) => {
        try {
          const wsEvent = event as WebSocketMessageEvent;
          const message = JSON.parse(wsEvent.data);
          logger.debug(MODULE, 'Received message', {type: message.type});
          logger.debug(MODULE, 'Raw content type', {contentType: typeof message.content});

          // 内容解析策略：content 可能为字符串或对象；若为字符串则尝试 JSON 解析以统一为对象格式，便于统一处理与分发
          let content = message.content;
          if (typeof content === 'string') {
            try {
              content = JSON.parse(content);
              logger.debug(MODULE, 'Content parsed from string');
            } catch (e) {
              logger.error(MODULE, 'Failed to parse content string', e);
            }
          }

          this.handleMessage(message.type, content);
        } catch (error) {
          logger.error(MODULE, 'Message parse error', error);
          logger.error(MODULE, 'Raw message', {data: (event as any).data});
        }
      };
    } catch (error) {
      logger.error(MODULE, 'Connection setup error', error);
    }
  }

  disconnect() {
    this.isIntentionalDisconnect = true;
    this.stopHeartbeat();

    // Clear reconnect timer if it exists
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
      logger.debug(MODULE, 'Reconnect timer cleared');
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private handleMessage(type: string, content: WebSocketContent) {
    switch (type) {
      case 'friend-online':
        this.handleFriendOnline(content as FriendOnlineContent);
        break;
      case 'friend-offline':
        this.handleFriendOffline(content as FriendOfflineContent);
        break;
      case 'friend-active':
        this.handleFriendActive(content as FriendActiveContent);
        break;
      case 'friend-update':
        this.handleFriendUpdate(content as FriendUpdateContent);
        break;
      case 'friend-location':
        this.handleFriendLocation(content as FriendLocationContent);
        break;
      case 'friend-add':
        this.handleFriendAdd(content as FriendAddContent);
        break;
      case 'friend-delete':
        this.handleFriendDelete(content as FriendDeleteContent);
        break;
      case 'notification':
        this.handleNotification(content as NotificationContent);
        break;
    }
  }

  private handleFriendOnline(content: FriendOnlineContent) {
    logger.debug(MODULE, 'friend-online debug', {
      contentType: typeof content,
      userId: content?.userId,
      hasUser: content?.user ? 'exists' : 'missing',
      displayName: content?.user?.displayName,
      worldName: content?.world?.name
    });

    const {userId, user, location, world} = content || {};

    if (!userId) {
      logger.error(MODULE, 'Missing userId in friend-online');
      return;
    }

    // 更新好友状态
    if (user) {
      useFriendStore.getState().updateFriend({
        ...user,
        id: userId,
        location,
      });
    }

    // 获取完整的好友信息（包括头像等）
    const friends = useFriendStore.getState().friends;
    const friend = friends.find(f => f.id === userId);

    // 优先使用 Friend Store 中的头像（完整 URL）
    const displayName =
      user?.displayName || friend?.displayName || user?.username || i18n.t('messages.unknown_user');
    const avatarUrl =
      friend?.currentAvatarThumbnailImageUrl ||
      user?.currentAvatarThumbnailImageUrl;

    logger.debug(MODULE, 'Final friend-online data', {
      displayName,
      avatarUrlPreview: avatarUrl?.substring(0, 50)
    });

    // 创建 Feed
    const feed = createOnlineFeed({
      userId: userId,
      displayName: user.displayName,
      location,
      worldName: world?.name,
      profilePicOverride: user.profilePicOverride,
      currentAvatarThumbnailImageUrl: user.currentAvatarThumbnailImageUrl,
      currentAvatarImageUrl: user.currentAvatarImageUrl,
      userIcon: user.userIcon,
      isFriend: true,
      isFavorite: useFriendStore.getState().getIsFavorite(userId),
    });
    useFeedStore.getState().addFeed(feed);
  }

  private handleFriendOffline(content: FriendOfflineContent) {
    logger.debug(MODULE, 'friend-offline debug', {
      userId: content?.userId,
    });

    const {userId, user} = content || {};

    if (!userId) {
      logger.error(MODULE, 'Missing userId in friend-offline');
      return;
    }

    // 更新好友状态
    if (user) {
      useFriendStore.getState().updateFriend({
        ...user,
        id: userId,
      });
    }

    // 获取完整的好友信息
    const friends = useFriendStore.getState().friends;
    const friend = friends.find(f => f.id === userId);

    // 优先使用 Friend Store 中的头像（完整 URL）
    const displayName =
      user?.displayName || friend?.displayName || user?.username || i18n.t('messages.unknown_user');
    const avatarUrl =
      friend?.currentAvatarThumbnailImageUrl ||
      user?.currentAvatarThumbnailImageUrl;

    logger.debug(MODULE, 'Final friend-offline data', {displayName});

    // 创建 Feed
    const feed = createOfflineFeed({
      userId: userId,
      displayName,
      profilePicOverride:
        friend?.profilePicOverride || user?.profilePicOverride,
      currentAvatarThumbnailImageUrl: avatarUrl,
      currentAvatarImageUrl:
        friend?.currentAvatarImageUrl || user?.currentAvatarImageUrl,
      userIcon: friend?.userIcon || user?.userIcon,
      isFriend: true,
      isFavorite: useFriendStore.getState().getIsFavorite(userId),
    });
    useFeedStore.getState().addFeed(feed);
  }

  private handleFriendActive(content: FriendActiveContent) {
    const {userId, user} = content;
    useFriendStore.getState().updateFriend({
      ...user,
      id: userId,
    });
  }

  private handleFriendUpdate(content: FriendUpdateContent) {
    const {userId, user} = content;

    if (!user || !userId) {
      logger.warn(MODULE, 'Missing user or userId in friend-update');
      return;
    }

    // 获取旧的好友信息
    const friends = useFriendStore.getState().friends;
    const oldFriend = friends.find(f => f.id === userId);

    logger.debug(MODULE, 'friend-update', {
      userId,
      displayName: user.displayName
    });

    // 更新好友信息
    useFriendStore.getState().updateFriend({
      ...user,
      id: userId,
    });

    // 如果没有旧数据，跳过（首次加载）
    if (!oldFriend) {
      logger.debug(MODULE, 'No old friend data, skipping feed creation');
      return;
    }


    // 检测变化并创建 Feed
    // 1. Bio 变化
    if (user.bio !== undefined && user.bio !== oldFriend.bio) {
      logger.info(MODULE, 'Bio changed', {
        oldBioPreview: oldFriend.bio?.substring(0, 30),
        newBioPreview: user.bio?.substring(0, 30)
      });

      const feed = createBioFeed({
        userId,
        displayName: user.displayName || oldFriend.displayName,
        bio: user.bio,
        previousBio: oldFriend.bio,
        isFriend: true,
        isFavorite: useFriendStore.getState().getIsFavorite(userId),
      });

      useFeedStore.getState().addFeed(feed);
    }

    // 2. 状态描述变化
    if (
      user.statusDescription !== undefined &&
      user.statusDescription !== oldFriend.statusDescription
    ) {
      logger.info(MODULE, 'Status changed', {
        oldStatus: oldFriend.statusDescription,
        newStatus: user.statusDescription
      });

      const feed = createStatusFeed({
        userId,
        displayName: user.displayName || oldFriend.displayName,
        status: user.status || oldFriend.status || 'active',
        statusDescription: user.statusDescription,
        previousStatus: oldFriend.status,
        previousStatusDescription: oldFriend.statusDescription,
        profilePicOverride:
          user.profilePicOverride || oldFriend.profilePicOverride,
        currentAvatarThumbnailImageUrl:
          user.currentAvatarThumbnailImageUrl ||
          oldFriend.currentAvatarThumbnailImageUrl,
        currentAvatarImageUrl:
          user.currentAvatarImageUrl || oldFriend.currentAvatarImageUrl,
        userIcon: user.userIcon || oldFriend.userIcon,
        isFriend: true,
        isFavorite: useFriendStore.getState().getIsFavorite(userId),
      });

      useFeedStore.getState().addFeed(feed);
    }

    // 3. 头像变化
    if (
      user.currentAvatarImageUrl !== undefined &&
      user.currentAvatarImageUrl !== oldFriend.currentAvatarImageUrl
    ) {
      logger.info(MODULE, 'Avatar changed', {userId});

      const feed = createAvatarFeed({
        userId,
        displayName: user.displayName || oldFriend.displayName,
        currentAvatarImageUrl: user.currentAvatarImageUrl,
        currentAvatarThumbnailImageUrl:
          user.currentAvatarThumbnailImageUrl ||
          oldFriend.currentAvatarThumbnailImageUrl ||
          '',
        avatarName:
          ((user.tags ?? oldFriend.tags)
            ?.find((t: string) => t.startsWith('avatar_')))
            ?.replace('avatar_', ''),
        previousCurrentAvatarImageUrl: oldFriend.currentAvatarImageUrl,
        previousCurrentAvatarThumbnailImageUrl:
          oldFriend.currentAvatarThumbnailImageUrl,
        profilePicOverride:
          user.profilePicOverride || oldFriend.profilePicOverride,
        userIcon: user.userIcon || oldFriend.userIcon,
        isFriend: true,
        isFavorite: useFriendStore.getState().getIsFavorite(userId),
      });

      useFeedStore.getState().addFeed(feed);
    }
  }

  private handleFriendLocation(content: FriendLocationContent) {
    const {userId, user, location, world, travelingToLocation: _travelingToLocation} = content;

    logger.debug(MODULE, 'friend-location debug', {
      userId,
      displayName: user?.displayName,
      avatarUrlPreview: user?.currentAvatarThumbnailImageUrl?.substring(0, 50),
      worldName: world?.name,
      location
    });

    // 更新好友状态
    if (user) {
      useFriendStore.getState().updateFriend({
        ...user,
        id: userId,
        location,
      });
    }

    // 跳过 traveling 或 offline 状态
    if (location === 'traveling' || location === 'offline' || location === '') {
      logger.debug(MODULE, 'Skipping feed for location', {location});
      return;
    }

    // 获取完整的好友信息（包括头像等）
    const friends = useFriendStore.getState().friends;
    const friend = friends.find(f => f.id === userId);

    logger.debug(MODULE, 'Friend lookup', {
      found: !!friend,
      displayName: friend?.displayName,
      avatarUrlPreview: friend?.currentAvatarThumbnailImageUrl?.substring(0, 80)
    });

    // 优先使用 Friend Store 中的头像（完整 URL），因为 WebSocket 返回的可能不完整
    const displayName =
      user?.displayName || friend?.displayName || user?.username || i18n.t('messages.unknown_user');
    const avatarUrl =
      friend?.currentAvatarThumbnailImageUrl ||
      user?.currentAvatarThumbnailImageUrl;

    logger.debug(MODULE, 'Final GPS data', {
      displayName,
      avatarUrlPreview: avatarUrl?.substring(0, 80)
    });

    const feed = createGPSFeed({
      userId: userId,
      displayName,
      location,
      worldName: world?.name,
      profilePicOverride:
        friend?.profilePicOverride || user?.profilePicOverride,
      currentAvatarThumbnailImageUrl: avatarUrl,
      currentAvatarImageUrl:
        friend?.currentAvatarImageUrl || user?.currentAvatarImageUrl,
      userIcon: friend?.userIcon || user?.userIcon,
      isFriend: true,
      isFavorite: useFriendStore.getState().getIsFavorite(userId),
    });
    useFeedStore.getState().addFeed(feed);
  }

  private handleFriendAdd(content: FriendAddContent) {
    const {userId, user} = content;

    // 获取 Friend Store 中的完整信息
    const friends = useFriendStore.getState().friends;
    const friend = friends.find(f => f.id === userId);

    const feed = createFriendFeed({
      userId: userId,
      displayName: user?.displayName || user?.username || i18n.t('friends.unknown_user'),
      profilePicOverride:
        friend?.profilePicOverride || user?.profilePicOverride,
      currentAvatarThumbnailImageUrl:
        friend?.currentAvatarThumbnailImageUrl ||
        user?.currentAvatarThumbnailImageUrl,
      currentAvatarImageUrl:
        friend?.currentAvatarImageUrl || user?.currentAvatarImageUrl,
      userIcon: friend?.userIcon || user?.userIcon,
      isFriend: true,
    });
    useFeedStore.getState().addFeed(feed);
  }

  private handleFriendDelete(content: FriendDeleteContent) {
    const {userId} = content;
    const feed = createUnfriendFeed({
      userId,
      displayName: i18n.t('messages.deleted_friend'),
    });
    useFeedStore.getState().addFeed(feed);
  }

  private handleNotification(content: NotificationContent) {
    useNotificationStore.getState().addNotification(content);
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({type: 'ping'}));
      }
    }, HEARTBEAT_INTERVAL);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  getConnectionState(): number | null {
    return this.ws?.readyState ?? null;
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  /**
   * 发送心跳包（用于前台服务）
   */
  sendHeartbeat(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({type: 'ping'}));
      logger.debug(MODULE, 'Heartbeat sent');
    }
  }

  /**
   * 获取连接状态信息（用于前台服务监控）
   */
  getConnectionInfo() {
    return {
      isConnected: this.isConnected(),
      readyState: this.ws?.readyState ?? null,
      reconnectAttempts: this.reconnectAttempts,
      maxReconnectAttempts: this.maxReconnectAttempts,
      hasAuthToken: !!this.authToken,
    };
  }

  /**
   * 强制重连（用于前台服务恢复连接）
   */
  async forceReconnect(): Promise<void> {
    logger.info(MODULE, 'Force reconnecting WebSocket');
    this.disconnect();

    // 等待一小段时间确保连接完全关闭
    await new Promise<void>(resolve => setTimeout(() => resolve(), 1000));
    
    // 重置重连计数器
    this.reconnectAttempts = 0;
    
    await this.connect();
  }

  /**
   * 设置最大重连次数（用于前台服务配置）
   */
  setMaxReconnectAttempts(attempts: number): void {
    this.maxReconnectAttempts = Math.max(1, attempts);
    logger.info(MODULE, 'Max reconnect attempts updated', { maxAttempts: this.maxReconnectAttempts });
  }
}

export const websocketService = new WebSocketService();
