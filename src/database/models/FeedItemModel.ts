/**
 * Feed 历史记录数据模型
 */

import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

export class FeedItemModel extends Model {
  static table = 'feed_items';

  // 基础字段
  @field('feed_id') feedId!: string;
  @field('type') type!: string;
  @field('author_id') authorId?: string;
  @field('author_name') authorName?: string;
  @field('content') content?: string;
  @field('location') location?: string;
  @field('world_id') worldId?: string;
  @field('world_name') worldName?: string;
  @field('thumbnail_url') thumbnailUrl?: string;

  // 状态字段
  @field('is_favorite') isFavorite!: boolean;
  @field('is_read') isRead!: boolean;

  // 时间戳
  @field('created_at') createdAt!: number;
  @field('updated_at') updatedAt!: number;
}
