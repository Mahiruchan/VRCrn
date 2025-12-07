/**
 * WatermelonDB 数据库表结构定义
 */

import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'feed_items',
      columns: [
        { name: 'feed_id', type: 'string' },
        { name: 'type', type: 'string' },
        { name: 'author_id', type: 'string', isOptional: true },
        { name: 'author_name', type: 'string', isOptional: true },
        { name: 'content', type: 'string', isOptional: true },
        { name: 'location', type: 'string', isOptional: true },
        { name: 'world_id', type: 'string', isOptional: true },
        { name: 'world_name', type: 'string', isOptional: true },
        { name: 'thumbnail_url', type: 'string', isOptional: true },
        { name: 'is_favorite', type: 'boolean' },
        { name: 'is_read', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'friends',
      columns: [
        { name: 'friend_id', type: 'string' },
        { name: 'display_name', type: 'string' },
        { name: 'username', type: 'string' },
        { name: 'status', type: 'string', isOptional: true },
        { name: 'bio', type: 'string', isOptional: true },
        { name: 'avatar_url', type: 'string', isOptional: true },
        { name: 'location', type: 'string', isOptional: true },
        { name: 'last_login', type: 'number', isOptional: true },
        { name: 'is_online', type: 'boolean' },
        { name: 'is_favorite', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'worlds',
      columns: [
        { name: 'world_id', type: 'string' },
        { name: 'name', type: 'string' },
        { name: 'author_id', type: 'string' },
        { name: 'author_name', type: 'string' },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'thumbnail_url', type: 'string', isOptional: true },
        { name: 'tags', type: 'string', isOptional: true }, // JSON array stored as string
        { name: 'capacity', type: 'number', isOptional: true },
        { name: 'occupants', type: 'number', isOptional: true },
        { name: 'is_favorite', type: 'boolean' },
        { name: 'is_visited', type: 'boolean' },
        { name: 'last_visited', type: 'number', isOptional: true },
        { name: 'visit_count', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'game_logs',
      columns: [
        { name: 'log_id', type: 'string' },
        { name: 'type', type: 'string' },
        { name: 'message', type: 'string' },
        { name: 'details', type: 'string', isOptional: true }, // JSON object stored as string
        { name: 'severity', type: 'string' }, // info, warning, error
        { name: 'source', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'statistics',
      columns: [
        { name: 'stat_id', type: 'string' },
        { name: 'type', type: 'string' },
        { name: 'value', type: 'number' },
        { name: 'string_value', type: 'string', isOptional: true },
        { name: 'category', type: 'string', isOptional: true },
        { name: 'period', type: 'string', isOptional: true }, // daily, weekly, monthly, all
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
  ],
});
