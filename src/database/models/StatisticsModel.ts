/**
 * 统计数据模型
 */

import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

export class StatisticsModel extends Model {
  static table = 'statistics';

  // 基础字段
  @field('stat_id') statId!: string;
  @field('type') type!: string;
  @field('value') value!: number;
  @field('string_value') stringValue?: string;
  @field('category') category?: string;
  @field('period') period?: string;

  // 时间戳
  @field('created_at') createdAt!: number;
  @field('updated_at') updatedAt!: number;
}
