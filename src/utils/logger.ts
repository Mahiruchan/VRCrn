/**
 * 统一日志管理服务
 * 
 * 提供结构化的日志记录功能，支持日志级别控制和模块化标签
 */

enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

interface LogEntry {
  level: LogLevel;
  module: string;
  message: string;
  timestamp: Date;
  data?: unknown;
}

interface LoggerConfig {
  minLevel: LogLevel;
  enableConsole: boolean;
  enableStorage: boolean;
  maxStoredLogs: number;
}

class Logger {
  private static instance: Logger;
  private config: LoggerConfig;
  private logs: LogEntry[] = [];

  private constructor(config?: Partial<LoggerConfig>) {
    this.config = {
      minLevel: __DEV__ ? LogLevel.DEBUG : LogLevel.INFO,
      enableConsole: true,
      enableStorage: false,
      maxStoredLogs: 1000,
      ...config,
    };
  }

  /**
   * 获取 Logger 单例
   */
  static getInstance(config?: Partial<LoggerConfig>): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger(config);
    }
    return Logger.instance;
  }

  /**
   * 调试级别日志
   */
  debug(module: string, message: string, data?: unknown): void {
    this.log(LogLevel.DEBUG, module, message, data);
  }

  /**
   * 信息级别日志
   */
  info(module: string, message: string, data?: unknown): void {
    this.log(LogLevel.INFO, module, message, data);
  }

  /**
   * 警告级别日志
   */
  warn(module: string, message: string, data?: unknown): void {
    this.log(LogLevel.WARN, module, message, data);
  }

  /**
   * 错误级别日志
   */
  error(module: string, message: string, data?: unknown): void {
    this.log(LogLevel.ERROR, module, message, data);
  }

  /**
   * 核心日志记录方法
   */
  private log(
    level: LogLevel,
    module: string,
    message: string,
    data?: unknown,
  ): void {
    if (level < this.config.minLevel) {
      return;
    }

    const entry: LogEntry = {
      level,
      module,
      message,
      timestamp: new Date(),
      data,
    };

    // 存储日志（如果启用）
    if (this.config.enableStorage) {
      this.logs.push(entry);
      if (this.logs.length > this.config.maxStoredLogs) {
        this.logs.shift();
      }
    }

    // 控制台输出（如果启用）
    if (this.config.enableConsole) {
      this.consoleOutput(entry);
    }
  }

  /**
   * 格式化控制台输出
   */
  private consoleOutput(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString().substring(11, 23);
    const levelStr = LogLevel[entry.level].padEnd(5);
    const prefix = `[${timestamp}] [${levelStr}] [${entry.module}]`;
    const message = `${prefix} ${entry.message}`;

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.log(message, entry.data ?? '');
        break;
      case LogLevel.INFO:
        console.info(message, entry.data ?? '');
        break;
      case LogLevel.WARN:
        console.warn(message, entry.data ?? '');
        break;
      case LogLevel.ERROR:
        console.error(message, entry.data ?? '');
        break;
    }
  }

  /**
   * 获取存储的日志
   */
  getLogs(filter?: {
    level?: LogLevel;
    module?: string;
    since?: Date;
  }): LogEntry[] {
    let filtered = this.logs;

    if (filter?.level !== undefined) {
      filtered = filtered.filter(log => log.level >= filter.level!);
    }

    if (filter?.module) {
      filtered = filtered.filter(log => log.module === filter.module);
    }

    if (filter?.since) {
      filtered = filtered.filter(log => log.timestamp >= filter.since!);
    }

    return filtered;
  }

  /**
   * 清空存储的日志
   */
  clearLogs(): void {
    this.logs = [];
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<LoggerConfig>): void {
    this.config = {...this.config, ...config};
  }

  /**
   * 设置最小日志级别
   */
  setMinLevel(level: LogLevel): void {
    this.config.minLevel = level;
  }
}

// 导出单例实例
export const logger = Logger.getInstance();

// 导出枚举供外部使用
export {LogLevel};

// 导出类型
export type {LogEntry, LoggerConfig};
