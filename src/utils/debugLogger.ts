/**
 * 调试日志工具
 * 用于统一管理应用的调试输出和状态监控
 */

export interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  category: string;
  message: string;
  data?: any;
}

class DebugLogger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000; // 最多保存1000条日志
  private isEnabled = __DEV__; // 仅在开发模式下启用

  /**
   * 记录信息日志
   */
  info(category: string, message: string, data?: any) {
    this.log('info', category, message, data);
  }

  /**
   * 记录警告日志
   */
  warn(category: string, message: string, data?: any) {
    this.log('warn', category, message, data);
  }

  /**
   * 记录错误日志
   */
  error(category: string, message: string, data?: any) {
    this.log('error', category, message, data);
  }

  /**
   * 记录调试日志
   */
  debug(category: string, message: string, data?: any) {
    this.log('debug', category, message, data);
  }

  /**
   * 内部日志记录方法
   */
  private log(level: LogEntry['level'], category: string, message: string, data?: any) {
    if (!this.isEnabled) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
      data,
    };

    // 添加到日志数组
    this.logs.push(entry);

    // 保持日志数量在限制内
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // 输出到控制台
    const logMessage = `[${entry.timestamp}] [${level.toUpperCase()}] [${category}] ${message}`;
    
    switch (level) {
      case 'error':
        console.error(logMessage, data || '');
        break;
      case 'warn':
        console.warn(logMessage, data || '');
        break;
      case 'debug':
        console.debug(logMessage, data || '');
        break;
      default:
        console.log(logMessage, data || '');
    }
  }

  /**
   * 获取所有日志
   */
  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  /**
   * 获取指定类别的日志
   */
  getLogsByCategory(category: string): LogEntry[] {
    return this.logs.filter(log => log.category === category);
  }

  /**
   * 获取指定级别的日志
   */
  getLogsByLevel(level: LogEntry['level']): LogEntry[] {
    return this.logs.filter(log => log.level === level);
  }

  /**
   * 清空日志
   */
  clearLogs() {
    this.logs = [];
  }

  /**
   * 导出日志为字符串
   */
  exportLogs(): string {
    return this.logs
      .map(log => {
        const dataStr = log.data ? ` | Data: ${JSON.stringify(log.data)}` : '';
        return `${log.timestamp} [${log.level.toUpperCase()}] [${log.category}] ${log.message}${dataStr}`;
      })
      .join('\n');
  }

  /**
   * 记录后台服务状态
   */
  logBackgroundServiceStatus(status: {
    isRunning: boolean;
    isWebSocketConnected: boolean;
    reconnectAttempts: number;
    lastHeartbeat?: Date;
    error?: string;
  }) {
    this.info('BackgroundService', 'Service Status Update', status);
  }

  /**
   * 记录WebSocket事件
   */
  logWebSocketEvent(event: string, data?: any) {
    this.debug('WebSocket', `Event: ${event}`, data);
  }

  /**
   * 记录应用状态变化
   */
  logAppStateChange(from: string, to: string, context?: any) {
    this.info('AppState', `State changed from ${from} to ${to}`, context);
  }
}

// 导出单例实例
export const debugLogger = new DebugLogger();

// 导出便捷方法
export const logInfo = (category: string, message: string, data?: any) => 
  debugLogger.info(category, message, data);

export const logWarn = (category: string, message: string, data?: any) => 
  debugLogger.warn(category, message, data);

export const logError = (category: string, message: string, data?: any) => 
  debugLogger.error(category, message, data);

export const logDebug = (category: string, message: string, data?: any) => 
  debugLogger.debug(category, message, data);