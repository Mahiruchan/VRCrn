/**
 * WatermelonDB 数据库配置
 *
 * 替代 MMKV 存储，提供无限数据存储能力
 */

import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { FeedItemModel } from './models/FeedItemModel';
import { FriendModel } from './models/FriendModel';
import { GameLogModel } from './models/GameLogModel';
import { StatisticsModel } from './models/StatisticsModel';
import { WorldModel } from './models/WorldModel';
import { schema } from './schema';

// SQLite 适配器配置
const adapter = new SQLiteAdapter({
schema,
// 可选配置
dbName: 'vrcrn_database',
// 启用 WAL 模式以提高性能
// useWAL: true,
// 可选：自定义数据库位置（仅限 Android）
// dbDir: '/path/to/database',
// 可选：加密数据库（需要额外配置）
// encryptionKey: 'your-encryption-key',
});

// 初始化数据库
export const database = new Database({
adapter,
modelClasses: [
FeedItemModel,
FriendModel,
WorldModel,
GameLogModel,
StatisticsModel,
],
});

// 导出数据库相关类型和工具
export { Q } from '@nozbe/watermelondb';
export { database as default };
