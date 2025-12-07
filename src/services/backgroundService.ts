import BackgroundActions from 'react-native-background-actions';

import i18n from '@/i18n';

import { debugLogger, logError,logInfo, logWarn } from '../utils/debugLogger';

import { notificationService } from './notificationService';
import { websocketService } from './websocket';

interface BackgroundServiceOptions {
  taskName: string;
  taskTitle: string;
  taskDesc: string;
  taskIcon: {
    name: string;
    type: string;
    package?: string;
  };
}

interface BackgroundTaskArguments {
  delay: number;
}

type BackgroundTask = (args?: BackgroundTaskArguments) => Promise<void>;

class BackgroundService {
  private isRunning = false;
  private backgroundTask: BackgroundTask | null = null;
  private heartbeatInterval: ReturnType<typeof setTimeout> | null = null;

  private defaultOptions: BackgroundServiceOptions = {
    taskName: 'VRCXWebSocket',
    taskTitle: i18n.t('services.background.task_title'),
    taskDesc: i18n.t('services.background.task_desc'),
    taskIcon: {
      name: 'ic_launcher',
      type: 'mipmap',
    },
  };

  /**
   * 启动前台服务
   */
  async start(options?: Partial<BackgroundServiceOptions>): Promise<void> {
    if (this.isRunning) {
      logInfo('BackgroundService', 'Service is already running');
      return;
    }

    // 确保serviceOptions正确合并并验证所有必需属性
    const serviceOptions: BackgroundServiceOptions = {
      taskName: this.defaultOptions.taskName,
      taskTitle: this.defaultOptions.taskTitle,
      taskDesc: this.defaultOptions.taskDesc,
      taskIcon: { ...this.defaultOptions.taskIcon },
      ...options
    };

    // 验证所有必需的属性
    if (!serviceOptions.taskName || typeof serviceOptions.taskName !== 'string') {
      logError('BackgroundService', 'Invalid taskName', { taskName: serviceOptions.taskName });
      throw new Error(i18n.t('errors.background_service.invalid_task_name'));
    }
    if (!serviceOptions.taskTitle || typeof serviceOptions.taskTitle !== 'string') {
      logError('BackgroundService', 'Invalid taskTitle', { taskTitle: serviceOptions.taskTitle });
      throw new Error(i18n.t('errors.background_service.invalid_task_title'));
    }
    if (!serviceOptions.taskDesc || typeof serviceOptions.taskDesc !== 'string') {
      logError('BackgroundService', 'Invalid taskDesc', { taskDesc: serviceOptions.taskDesc });
      throw new Error(i18n.t('errors.background_service.invalid_task_desc'));
    }
    if (!serviceOptions.taskIcon || !serviceOptions.taskIcon.name || !serviceOptions.taskIcon.type) {
      logError('BackgroundService', 'Invalid taskIcon', { taskIcon: serviceOptions.taskIcon });
      throw new Error(i18n.t('errors.background_service.invalid_task_icon'));
    }

    logInfo('BackgroundService', 'Starting service with validated options', serviceOptions);

    try {
      // 定义后台任务
      this.backgroundTask = async (taskDataArguments?: BackgroundTaskArguments) => {
        const delay = taskDataArguments?.delay ?? 0;
        logInfo('BackgroundService', 'Background task started', { delay });
        
        await new Promise(async (resolve) => {
          try {
            // 确保WebSocket连接
            if (!websocketService.isConnected()) {
              logInfo('BackgroundService', 'WebSocket not connected, attempting to connect');
              await websocketService.connect();
            } else {
              logInfo('BackgroundService', 'WebSocket already connected');
            }

            // 保持连接活跃的心跳循环
            this.heartbeatInterval = setInterval(async () => {
              if (BackgroundActions.isRunning()) {
                try {
                  // 记录服务状态
                  const wsInfo = websocketService.getConnectionInfo();
                  const serviceStatus = {
                    isRunning: BackgroundActions.isRunning(),
                    isWebSocketConnected: websocketService.isConnected(),
                    reconnectAttempts: wsInfo.reconnectAttempts,
                    lastHeartbeat: new Date(),
                  };

                  debugLogger.logBackgroundServiceStatus(serviceStatus);
                  
                  // 检查WebSocket连接状态
                  if (!websocketService.isConnected()) {
                    logWarn('BackgroundService', 'WebSocket disconnected, attempting reconnect');
                    await websocketService.connect();
                    
                    // 更新通知状态
                    await BackgroundActions.updateNotification({
                      taskDesc: i18n.t('services.background.reconnecting'),
                    });
                  } else {
                    // 发送心跳
                    websocketService.sendHeartbeat();
                    logInfo('BackgroundService', 'Heartbeat sent successfully');
                    
                    // 更新通知状态
                    await BackgroundActions.updateNotification({
                      taskDesc: i18n.t('services.background.connected'),
                    });
                  }
                  
                } catch (error) {
                  logError('BackgroundService', 'Heartbeat error', error);
                  
                  // 发送错误通知
                  await notificationService.showNotification(
                    i18n.t('services.background.connection_problem_title'),
                    i18n.t('services.background.connection_problem_desc')
                  );
                  
                  // 更新前台服务通知
                  await BackgroundActions.updateNotification({
                    taskDesc: i18n.t('services.background.retrying'),
                  });
                }
              } else {
                logInfo('BackgroundService', 'Background service stopped, clearing interval');
                if (this.heartbeatInterval) {
                  clearInterval(this.heartbeatInterval);
                  this.heartbeatInterval = null;
                }
                resolve(undefined);
              }
            }, delay || 30000); // 默认30秒心跳间隔
            
          } catch (error) {
            logError('BackgroundService', 'Task initialization error', error);
            resolve(undefined);
          }
        });
      };

      // 启动后台服务
      logInfo('BackgroundService', 'Starting BackgroundActions');
      
      // 构建BackgroundActions配置并验证
      const backgroundActionsConfig = {
        taskName: serviceOptions.taskName,
        taskTitle: serviceOptions.taskTitle,
        taskDesc: serviceOptions.taskDesc,
        taskIcon: serviceOptions.taskIcon,
        color: '#ff00ff',
        linkingURI: 'vrcx://background-service',
        parameters: {
          delay: 30000, // 30秒心跳间隔
        },
      };

      logInfo('BackgroundService', 'BackgroundActions config', backgroundActionsConfig);
      
      // 最终验证配置对象
      if (!backgroundActionsConfig.taskName) {
        throw new Error('taskName is required for BackgroundActions.start');
      }
      if (!backgroundActionsConfig.taskTitle) {
        throw new Error('taskTitle is required for BackgroundActions.start');
      }
      if (!backgroundActionsConfig.taskDesc) {
        throw new Error('taskDesc is required for BackgroundActions.start');
      }
      if (!backgroundActionsConfig.taskIcon) {
        throw new Error('taskIcon is required for BackgroundActions.start');
      }

      if (!this.backgroundTask) {
        throw new Error('Background task not initialized');
      }

      await BackgroundActions.start(this.backgroundTask, backgroundActionsConfig);

      this.isRunning = true;
      logInfo('BackgroundService', 'Service started successfully');

      // 发送启动通知
      await notificationService.showNotification(
        i18n.t('services.background.service_title'),
        i18n.t('services.background.service_started')
      );

    } catch (error) {
      logError('BackgroundService', 'Failed to start service', error);
      this.isRunning = false;
      throw error;
    }
  }
  /**
   * 停止后台服务
   */
  async stop(): Promise<void> {
    try {
      logInfo('BackgroundService', 'Stopping background service');
      
      if (!this.isServiceRunning()) {
        logWarn('BackgroundService', 'Service not running, skipping stop');
        return;
      }

      // 清除心跳定时器
      if (this.heartbeatInterval) {
        clearInterval(this.heartbeatInterval);
        this.heartbeatInterval = null;
        logInfo('BackgroundService', 'Heartbeat interval cleared');
      }

      // 停止后台任务
      await BackgroundActions.stop();
      this.isRunning = false;
      
      logInfo('BackgroundService', 'Background service stopped successfully');
      
      // 发送停止通知
      await notificationService.showNotification(
        i18n.t('services.background.service_stopped'),
        i18n.t('services.background.websocket_disconnected')
      );
      
    } catch (error) {
      logError('BackgroundService', 'Failed to stop background service', error);
      throw error;
    }
  }

  /**
   * 检查服务是否正在运行
   */
  isServiceRunning(): boolean {
    const isRunning = BackgroundActions.isRunning();
    logInfo('BackgroundService', 'Service running status check', { isRunning, internalFlag: this.isRunning });
    return isRunning;
  }

  /**
   * 更新通知内容
   */
  async updateNotification(title: string, description: string): Promise<void> {
    try {
      if (this.isServiceRunning()) {
        await BackgroundActions.updateNotification({
          taskTitle: title,
          taskDesc: description,
        });
        logInfo('BackgroundService', 'Notification updated', { title, description });
      } else {
        logWarn('BackgroundService', 'Cannot update notification - service not running');
      }
    } catch (error) {
      logError('BackgroundService', 'Failed to update notification', error);
    }
  }

  /**
   * 获取服务信息
   */
  getServiceInfo() {
    const info = {
      isRunning: this.isServiceRunning(),
      isWebSocketConnected: websocketService.isConnected(),
      lastUpdate: new Date().toISOString(),
    };
    
    logInfo('BackgroundService', 'Service info requested', info);
    return info;
  }

  /**
   * 重启服务
   */
  async restart(): Promise<void> {
    try {
      logInfo('BackgroundService', 'Restarting background service');
      
      await this.stop();
      
      // 等待一秒确保完全停止
      await new Promise<void>(resolve => setTimeout(() => resolve(), 1000));
      
      await this.start({
        taskTitle: i18n.t('services.background.task_title'),
        taskDesc: i18n.t('services.background.keep_connection'),
      });
      
      logInfo('BackgroundService', 'Background service restarted successfully');
      
    } catch (error) {
      logError('BackgroundService', 'Failed to restart background service', error);
      throw error;
    }
  }
}

export const backgroundService = new BackgroundService();