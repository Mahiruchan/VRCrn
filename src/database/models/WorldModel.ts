/**
 * 世界/avatar 缓存数据模型
 */

import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

export class WorldModel extends Model {
  static table = 'worlds';

  // 基础字段
  @field('world_id') worldId!: string;
  @field('name') name!: string;
  @field('author_id') authorId!: string;
  @field('author_name') authorName!: string;
  @field('description') description?: string;
  @field('thumbnail_url') thumbnailUrl?: string;
  @field('tags') tags?: string; // JSON array stored as string
  @field('capacity') capacity?: number;
  @field('occupants') occupants?: number;

  // 状态字段
  @field('is_favorite') isFavorite!: boolean;
  @field('is_visited') isVisited!: boolean;
  @field('last_visited') lastVisited?: number;
  @field('visit_count') visitCount!: number;

  // 时间戳
  @field('created_at') createdAt!: number;
  @field('updated_at') updatedAt!: number;

  // 辅助方法：解析标签
  get parsedTags(): string[] {
    try {
      return this.tags ? JSON.parse(this.tags) : [];
    } catch (error) {
      return [];
    }
  }
}
