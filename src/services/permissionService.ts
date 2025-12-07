import { Alert,PermissionsAndroid, Platform } from 'react-native';

import notifee from '@notifee/react-native';

import i18n from '@/i18n';

import { logger } from '../utils/logger';

const MODULE = 'PermissionService';

export interface PermissionStatus {
  notifications: boolean;
  backgroundService: boolean;
  batteryOptimization: boolean;
}

class PermissionService {
  private permissionStatus: PermissionStatus = {
    notifications: false,
    backgroundService: false,
    batteryOptimization: false,
  };

  /**
   * 初始化并请求所有必要权限
   */
  async initialize(): Promise<PermissionStatus> {
    logger.info(MODULE, 'Initializing permission service');

    if (Platform.OS === 'android') {
      await this.requestAndroidPermissions();
    } else {
      await this.requestIOSPermissions();
    }

    return this.permissionStatus;
  }

  /**
   * 请求Android权限
   */
  private async requestAndroidPermissions(): Promise<void> {
    try {
      // 1. 请求通知权限
      await this.requestNotificationPermission();

      // 2. 请求后台服务相关权限
      await this.requestBackgroundServicePermissions();

      // 3. 检查电池优化设置
      await this.checkBatteryOptimization();

    } catch (error) {
      logger.error(MODULE, 'Failed to request Android permissions', error);
    }
  }

  /**
   * 请求iOS权限
   */
  private async requestIOSPermissions(): Promise<void> {
    try {
      // iOS主要需要通知权限
      await this.requestNotificationPermission();
      
      // iOS后台服务权限通过Info.plist配置，不需要运行时请求
      this.permissionStatus.backgroundService = true;
      this.permissionStatus.batteryOptimization = true;

    } catch (error) {
      logger.error(MODULE, 'Failed to request iOS permissions', error);
    }
  }

  /**
   * 请求通知权限
   */
  private async requestNotificationPermission(): Promise<void> {
    try {
      logger.info(MODULE, 'Requesting notification permission');
      
      const settings = await notifee.requestPermission();
      this.permissionStatus.notifications = settings.authorizationStatus >= 1;
      
      logger.info(MODULE, 'Notification permission result', {
        granted: this.permissionStatus.notifications,
        status: settings.authorizationStatus
      });

      if (!this.permissionStatus.notifications) {
        this.showPermissionDeniedAlert(i18n.t('permissions.notification'), i18n.t('permissions.notification_desc'));
      }

    } catch (error) {
      logger.error(MODULE, 'Failed to request notification permission', error);
    }
  }

  /**
   * 请求后台服务权限
   */
  private async requestBackgroundServicePermissions(): Promise<void> {
    if (Platform.OS !== 'android') return;

    try {
      logger.info(MODULE, 'Requesting background service permissions');

      // Android 6.0+ 需要请求的权限
      const wakeLockPermission = 'android.permission.WAKE_LOCK';
      const permissions: string[] = [wakeLockPermission];

      // Android 13+ 需要额外的通知权限
      if (Platform.Version >= 33) {
        permissions.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      }

      const results = await PermissionsAndroid.requestMultiple(permissions as any);

      // 检查权限结果
      const wakeLockGranted = (results as any)[wakeLockPermission] === PermissionsAndroid.RESULTS.GRANTED;
      const notificationGranted = Platform.Version >= 33 
        ? results[PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS] === PermissionsAndroid.RESULTS.GRANTED
        : true; // Android 13以下默认授予

      this.permissionStatus.backgroundService = wakeLockGranted && notificationGranted;

      logger.info(MODULE, 'Background service permission results', {
        wakeLock: wakeLockGranted,
        notifications: notificationGranted,
        overall: this.permissionStatus.backgroundService
      });

      if (!this.permissionStatus.backgroundService) {
        this.showPermissionDeniedAlert(
          i18n.t('permissions.background_service'),
          i18n.t('permissions.background_service_desc')
        );
      }

    } catch (error) {
      logger.error(MODULE, 'Failed to request background service permissions', error);
    }
  }

  /**
   * 检查电池优化设置
   */
  private async checkBatteryOptimization(): Promise<void> {
    if (Platform.OS !== 'android') return;

    try {
      // 检查是否在电池优化白名单中
      const isIgnoringBatteryOptimizations = await notifee.isBatteryOptimizationEnabled();
      this.permissionStatus.batteryOptimization = !isIgnoringBatteryOptimizations;

      logger.info(MODULE, 'Battery optimization status', {
        isOptimized: isIgnoringBatteryOptimizations,
        isWhitelisted: this.permissionStatus.batteryOptimization
      });

      if (isIgnoringBatteryOptimizations) {
        this.showBatteryOptimizationAlert();
      }

    } catch (error) {
      logger.error(MODULE, 'Failed to check battery optimization', error);
      // 如果检查失败，假设没有优化限制
      this.permissionStatus.batteryOptimization = true;
    }
  }

  /**
   * 显示权限被拒绝的提示
   */
  private showPermissionDeniedAlert(permissionName: string, description: string): void {
    Alert.alert(
      `${permissionName}${i18n.t('permissions.denied')}`,
      `${description}${i18n.t('permissions.denied_desc')}`,
      [
        { text: i18n.t('permissions.later'), style: 'cancel' },
        {
          text: i18n.t('permissions.go_settings'), 
          onPress: () => {
            // 可以添加跳转到设置页面的逻辑
            logger.info(MODULE, 'User chose to go to settings');
          }
        }
      ]
    );
  }

  /**
   * 显示电池优化提示
   */
  private showBatteryOptimizationAlert(): void {
    Alert.alert(
      i18n.t('permissions.battery_optimization_title'),
      i18n.t('permissions.battery_optimization_desc'),
      [
        { text: i18n.t('permissions.later'), style: 'cancel' },
        {
          text: i18n.t('permissions.go_settings'), 
          onPress: async () => {
            try {
              await notifee.openBatteryOptimizationSettings();
            } catch (error) {
              logger.error(MODULE, 'Failed to open battery optimization settings', error);
            }
          }
        }
      ]
    );
  }

  /**
   * 获取当前权限状态
   */
  getPermissionStatus(): PermissionStatus {
    return { ...this.permissionStatus };
  }

  /**
   * 检查是否所有权限都已授予
   */
  areAllPermissionsGranted(): boolean {
    return this.permissionStatus.notifications && 
           this.permissionStatus.backgroundService && 
           this.permissionStatus.batteryOptimization;
  }

  /**
   * 重新检查权限状态
   */
  async recheckPermissions(): Promise<PermissionStatus> {
    logger.info(MODULE, 'Rechecking permissions');
    return await this.initialize();
  }
}

export const permissionService = new PermissionService();