/**
 * 通知服务
 * 使用 @notifee/react-native 实现真正的系统推送通知
 */

import {Platform} from 'react-native';

import notifee, {AndroidCategory, type AndroidChannel, AndroidImportance} from '@notifee/react-native';

import i18n from '@/i18n';
import {logger} from '@/utils/logger';

const MODULE = 'NotificationService';

class NotificationService {
  private enabled = true;
  private channelId = 'vrchat-feed';
  private permissionGranted = false;

  /**
   * 初始化通知渠道（Android）
   */
  async initialize() {
    if (Platform.OS === 'android') {
      // 创建通知渠道 - 使用最高优先级确保前台弹出
      await notifee.createChannel({
        id: this.channelId,
        name: i18n.t('errors.notification.feed.channel_name'),
        importance: AndroidImportance.HIGH, // 最高优先级
        sound: 'default',
        vibration: true,
        // 震动模式：[延迟ms, 震动ms, 暂停ms, 震动ms] - 所有值必须是正数
        vibrationPattern: [100, 300, 200, 300],
        lightColor: '#6750A4',
        lights: true,
        badge: true,
      });
      logger.info(MODULE, 'Channel created with HIGH importance');
      
      // 请求通知权限（一次性）
      const settings = await notifee.requestPermission();
      this.permissionGranted = settings.authorizationStatus >= 1;
      logger.info(MODULE, 'Permission', {granted: this.permissionGranted});
      
      // 检查通知渠道配置
      const channels = await notifee.getChannels();
      const ourChannel = channels.find((c: AndroidChannel) => c.id === this.channelId);
      if (ourChannel) {
        logger.debug(MODULE, 'Channel config', {
          importance: ourChannel.importance,
          sound: ourChannel.sound,
          vibration: ourChannel.vibration,
        });
        
        // 检查是否被用户在系统设置中降级
        if (ourChannel.importance && ourChannel.importance < AndroidImportance.HIGH) {
          logger.warn(MODULE, 'Notification importance downgraded by system', {
            current: ourChannel.importance,
            expected: AndroidImportance.HIGH
          });
        }
      }
    }
  }

  /**
   * 显示系统通知
   */
  async showNotification(title: string, body: string) {
    if (!this.enabled) {
      logger.debug(MODULE, 'Notifications disabled');
      return;
    }

    // 强化参数验证 - 确保title和body都是有效的字符串
    let validTitle: string;
    let validBody: string;

    try {
      // 处理title参数
      if (title === null || title === undefined) {
        validTitle = i18n.t('errors.notification.default_title');
        logger.warn(MODULE, 'Title is null/undefined, using default');
      } else if (typeof title === 'string') {
        validTitle = title.trim() || i18n.t('errors.notification.default_title');
      } else if (typeof title === 'object') {
        // 如果是对象，尝试转换为字符串
        validTitle = JSON.stringify(title);
        logger.warn(MODULE, 'Title is object, converted to JSON string', {original: title, converted: validTitle});
      } else {
        validTitle = String(title);
        logger.warn(MODULE, 'Title converted to string', {original: title, type: typeof title, converted: validTitle});
      }

      // 处理body参数
      if (body === null || body === undefined) {
        validBody = i18n.t('errors.notification.feed.no_content');
        logger.warn(MODULE, 'Body is null/undefined, using default');
      } else if (typeof body === 'string') {
        validBody = body.trim() || i18n.t('errors.notification.feed.no_content');
      } else if (typeof body === 'object') {
        // 如果是对象，尝试转换为字符串
        validBody = JSON.stringify(body);
        logger.warn(MODULE, 'Body is object, converted to JSON string', {original: body, converted: validBody});
      } else {
        validBody = String(body);
        logger.warn(MODULE, 'Body converted to string', {original: body, type: typeof body, converted: validBody});
      }

      // 最终验证
      if (!validTitle || !validBody) {
        logger.error(MODULE, 'Failed to create valid title/body', {validTitle, validBody});
        return;
      }

    } catch (conversionError) {
      logger.error(MODULE, 'Parameter conversion error', {title, body, error: conversionError});
      return;
    }

    // 权限状态处理：在初始化阶段可能尚未授予通知权限，此时主动请求以确保首次展示成功
    if (!this.permissionGranted) {
      logger.info(MODULE, 'Permission not granted, requesting');
      const settings = await notifee.requestPermission();
      this.permissionGranted = settings.authorizationStatus >= 1;
      if (!this.permissionGranted) {
        logger.warn(MODULE, 'Permission denied by user');
        return;
      }
    }

    logger.info(MODULE, 'Showing notification', {title: validTitle, body: validBody});

    try {
      // 显示通知（使用唯一ID避免被系统合并）
      const notificationId = `vrchat-${Date.now()}-${Math.random()}`;
      
      // 确保所有必需的字段都有值
      const notificationConfig = {
        id: notificationId,
        title: validTitle, // 使用验证后的字符串
        body: validBody,   // 使用验证后的字符串
        android: {
          channelId: this.channelId,
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
          smallIcon: 'ic_launcher',
          color: '#6750A4',
          showTimestamp: true,
          timestamp: Date.now(),
          category: AndroidCategory.MESSAGE,
          // Heads-up notification 关键配置
          autoCancel: true,
          sound: 'default', // 必须有声音才能弹出
          vibrationPattern: [100, 300, 200, 300],
          showChronometer: false,
          onlyAlertOnce: false, // 每次都提醒
        },
        ios: {
          sound: 'default',
          // iOS 在前台显示
          foregroundPresentationOptions: {
            alert: true,
            badge: true,
            sound: true,
          },
        },
      };
      
      logger.debug(MODULE, 'Notification config', notificationConfig);
      const displayedId = await notifee.displayNotification(notificationConfig);

      logger.debug(MODULE, 'Notification displayed', {id: displayedId});
    } catch (error) {
      logger.error(MODULE, 'Notification display error', error);
    }
  }

  /**
   * 启用/禁用通知
   */
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    logger.info(MODULE, 'Notifications', {enabled});
  }

  /**
   * 检查是否启用
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * 打开系统通知设置（让用户手动配置）
   */
  async openSettings() {
    try {
      await notifee.openNotificationSettings(this.channelId);
      logger.info(MODULE, 'Opening notification settings');
    } catch (error) {
      logger.error(MODULE, 'Failed to open settings', error);
    }
  }

  /**
   * 清除所有通知
   */
  async clearAll() {
    await notifee.cancelAllNotifications();
    logger.info(MODULE, 'All notifications cleared');
  }
}

export const notificationService = new NotificationService();
