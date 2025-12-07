/**
 * 好友历史记录数据模型
 */

import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

export class FriendModel extends Model {
  static table = 'friends';

  // 基础字段
  @field('friend_id') friendId!: string;
  @field('display_name') displayName!: string;
  @field('username') username!: string;
  @field('status') status?: string;
  @field('bio') bio?: string;
  @field('avatar_url') avatarUrl?: string;
  @field('location') location?: string;

  // 状态字段
  @field('last_login') lastLogin?: number;
  @field('is_online') isOnline!: boolean;
  @field('is_favorite') isFavorite!: boolean;

  // 时间戳
  @field('created_at') createdAt!: number;
  @field('updated_at') updatedAt!: number;
}
