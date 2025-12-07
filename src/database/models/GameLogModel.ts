/**
 * 游戏日志数据模型
 */

import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

export class GameLogModel extends Model {
  static table = 'game_logs';

  // 基础字段
  @field('log_id') logId!: string;
  @field('type') type!: string;
  @field('message') message!: string;
  @field('details') details?: string; // JSON object stored as string
  @field('severity') severity!: string;
  @field('source') source?: string;

  // 时间戳
  @field('created_at') createdAt!: number;

  // 辅助方法：解析详情
  get parsedDetails(): Record<string, any> {
    try {
      return this.details ? JSON.parse(this.details) : {};
    } catch (error) {
      return {};
    }
  }

  // 辅助方法：获取日志级别样式
  get severityStyle(): string {
    switch (this.severity.toLowerCase()) {
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'info':
      default:
        return 'info';
    }
  }
}
