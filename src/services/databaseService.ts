/**
 * 数据库服务层，封装 WatermelonDB 操作
 *
 * 提供 Feed 历史、游戏日志、好友历史、世界/avatar 缓存、统计数据等的增删改查操作
 */

import { lt, where } from '@nozbe/watermelondb/QueryDescription';

import { database, Q } from '@/database';
import type { FeedItemModel } from '@/database/models/FeedItemModel';
import type { FriendModel } from '@/database/models/FriendModel';
import type { GameLogModel } from '@/database/models/GameLogModel';
import type { StatisticsModel } from '@/database/models/StatisticsModel';
import type { WorldModel } from '@/database/models/WorldModel';
import { logger } from '@/utils/logger';

const MODULE = 'DatabaseService';

/**
 * Feed 历史记录服务
 */
export const feedService = {
  /**
   * 获取所有 Feed 项
   */
  async getAllFeedItems(): Promise<FeedItemModel[]> {
    try {
      const feedCollection = database.get<FeedItemModel>('feed_items');
      const items = await feedCollection.query(
        Q.sortBy('created_at', Q.desc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${items.length} feed items`);
      return items;
    } catch (error) {
      logger.error(MODULE, 'Failed to get feed items', error);
      return [];
    }
  },

  /**
   * 获取未读 Feed 项
   */
  async getUnreadFeedItems(): Promise<FeedItemModel[]> {
    try {
      const feedCollection = database.get<FeedItemModel>('feed_items');
      const items = await feedCollection.query(
        Q.where('is_read', false),
        Q.sortBy('created_at', Q.desc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${items.length} unread feed items`);
      return items;
    } catch (error) {
      logger.error(MODULE, 'Failed to get unread feed items', error);
      return [];
    }
  },

  /**
   * 获取收藏的 Feed 项
   */
  async getFavoriteFeedItems(): Promise<FeedItemModel[]> {
    try {
      const feedCollection = database.get<FeedItemModel>('feed_items');
      const items = await feedCollection.query(
        Q.where('is_favorite', true),
        Q.sortBy('created_at', Q.desc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${items.length} favorite feed items`);
      return items;
    } catch (error) {
      logger.error(MODULE, 'Failed to get favorite feed items', error);
      return [];
    }
  },

  /**
   * 添加 Feed 项
   */
  async addFeedItem(item: Partial<FeedItemModel>): Promise<FeedItemModel | null> {
    try {
      const feedCollection = database.get<FeedItemModel>('feed_items');
      const newItem = await database.write(async () => {
        return feedCollection.create((record) => {
          record.feedId = item.feedId || `feed_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          record.type = item.type || 'unknown';
          record.authorId = item.authorId;
          record.authorName = item.authorName;
          record.content = item.content;
          record.location = item.location;
          record.worldId = item.worldId;
          record.worldName = item.worldName;
          record.thumbnailUrl = item.thumbnailUrl;
          record.isFavorite = item.isFavorite || false;
          record.isRead = item.isRead || false;
          record.createdAt = item.createdAt || Date.now();
          record.updatedAt = item.updatedAt || Date.now();
        });
      });
      logger.debug(MODULE, `Added feed item: ${newItem.feedId}`);
      return newItem;
    } catch (error) {
      logger.error(MODULE, 'Failed to add feed item', error);
      return null;
    }
  },

  /**
   * 更新 Feed 项
   */
  async updateFeedItem(feedId: string, updates: Partial<FeedItemModel>): Promise<boolean> {
    try {
      const feedCollection = database.get<FeedItemModel>('feed_items');
      const item = await feedCollection.find(feedId);
      await database.write(async () => {
        item.update((record) => {
          if (updates.type !== undefined) record.type = updates.type;
          if (updates.authorId !== undefined) record.authorId = updates.authorId;
          if (updates.authorName !== undefined) record.authorName = updates.authorName;
          if (updates.content !== undefined) record.content = updates.content;
          if (updates.location !== undefined) record.location = updates.location;
          if (updates.worldId !== undefined) record.worldId = updates.worldId;
          if (updates.worldName !== undefined) record.worldName = updates.worldName;
          if (updates.thumbnailUrl !== undefined) record.thumbnailUrl = updates.thumbnailUrl;
          if (updates.isFavorite !== undefined) record.isFavorite = updates.isFavorite;
          if (updates.isRead !== undefined) record.isRead = updates.isRead;
          record.updatedAt = Date.now();
        });
      });
      logger.debug(MODULE, `Updated feed item: ${feedId}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to update feed item: ${feedId}`, error);
      return false;
    }
  },

  /**
   * 删除 Feed 项
   */
  async deleteFeedItem(feedId: string): Promise<boolean> {
    try {
      const feedCollection = database.get<FeedItemModel>('feed_items');
      const item = await feedCollection.find(feedId);
      await database.write(async () => {
        await item.markAsDeleted();
      });
      logger.debug(MODULE, `Deleted feed item: ${feedId}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to delete feed item: ${feedId}`, error);
      return false;
    }
  },

  /**
   * 清空所有 Feed 项
   */
  async clearAllFeedItems(): Promise<boolean> {
    try {
      const feedCollection = database.get<FeedItemModel>('feed_items');
      const items = await feedCollection.query().fetch();
      await database.write(async () => {
        for (const item of items) {
          await item.markAsDeleted();
        }
      });
      logger.info(MODULE, `Cleared all ${items.length} feed items`);
      return true;
    } catch (error) {
      logger.error(MODULE, 'Failed to clear all feed items', error);
      return false;
    }
  },

  /**
   * 获取 Feed 项数量
   */
  async getFeedItemCount(): Promise<number> {
    try {
      const feedCollection = database.get<FeedItemModel>('feed_items');
      const count = await feedCollection.query().fetchCount();
      logger.debug(MODULE, `Feed item count: ${count}`);
      return count;
    } catch (error) {
      logger.error(MODULE, 'Failed to get feed item count', error);
      return 0;
    }
  },
};

/**
 * 好友历史记录服务
 */
export const friendService = {
  /**
   * 获取所有好友
   */
  async getAllFriends(): Promise<FriendModel[]> {
    try {
      const friendCollection = database.get<FriendModel>('friends');
      const friends = await friendCollection.query(
        Q.sortBy('display_name', Q.asc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${friends.length} friends`);
      return friends;
    } catch (error) {
      logger.error(MODULE, 'Failed to get friends', error);
      return [];
    }
  },

  /**
   * 获取在线好友
   */
  async getOnlineFriends(): Promise<FriendModel[]> {
    try {
      const friendCollection = database.get<FriendModel>('friends');
      const friends = await friendCollection.query(
        Q.where('is_online', true),
        Q.sortBy('display_name', Q.asc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${friends.length} online friends`);
      return friends;
    } catch (error) {
      logger.error(MODULE, 'Failed to get online friends', error);
      return [];
    }
  },

  /**
   * 获取收藏的好友
   */
  async getFavoriteFriends(): Promise<FriendModel[]> {
    try {
      const friendCollection = database.get<FriendModel>('friends');
      const friends = await friendCollection.query(
        Q.where('is_favorite', true),
        Q.sortBy('display_name', Q.asc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${friends.length} favorite friends`);
      return friends;
    } catch (error) {
      logger.error(MODULE, 'Failed to get favorite friends', error);
      return [];
    }
  },

  /**
   * 根据好友 ID 获取好友
   */
  async getFriendById(friendId: string): Promise<FriendModel | null> {
    try {
      const friendCollection = database.get<FriendModel>('friends');
      const friend = await friendCollection.find(friendId);
      logger.debug(MODULE, `Fetched friend: ${friendId}`);
      return friend;
    } catch (error) {
      logger.error(MODULE, `Failed to get friend by ID: ${friendId}`, error);
      return null;
    }
  },

  /**
   * 添加好友
   */
  async addFriend(friend: Partial<FriendModel>): Promise<FriendModel | null> {
    try {
      const friendCollection = database.get<FriendModel>('friends');
      const newFriend = await database.write(async () => {
        return friendCollection.create((record) => {
          record.friendId = friend.friendId || `friend_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          record.displayName = friend.displayName || 'Unknown';
          record.username = friend.username || 'unknown';
          record.status = friend.status;
          record.bio = friend.bio;
          record.avatarUrl = friend.avatarUrl;
          record.location = friend.location;
          record.lastLogin = friend.lastLogin;
          record.isOnline = friend.isOnline || false;
          record.isFavorite = friend.isFavorite || false;
          record.createdAt = friend.createdAt || Date.now();
          record.updatedAt = friend.updatedAt || Date.now();
        });
      });
      logger.debug(MODULE, `Added friend: ${newFriend.friendId}`);
      return newFriend;
    } catch (error) {
      logger.error(MODULE, 'Failed to add friend', error);
      return null;
    }
  },

  /**
   * 更新好友信息
   */
  async updateFriend(friendId: string, updates: Partial<FriendModel>): Promise<boolean> {
    try {
      const friendCollection = database.get<FriendModel>('friends');
      const friend = await friendCollection.find(friendId);
      await database.write(async () => {
        friend.update((record) => {
          if (updates.displayName !== undefined) record.displayName = updates.displayName;
          if (updates.username !== undefined) record.username = updates.username;
          if (updates.status !== undefined) record.status = updates.status;
          if (updates.bio !== undefined) record.bio = updates.bio;
          if (updates.avatarUrl !== undefined) record.avatarUrl = updates.avatarUrl;
          if (updates.location !== undefined) record.location = updates.location;
          if (updates.lastLogin !== undefined) record.lastLogin = updates.lastLogin;
          if (updates.isOnline !== undefined) record.isOnline = updates.isOnline;
          if (updates.isFavorite !== undefined) record.isFavorite = updates.isFavorite;
          record.updatedAt = Date.now();
        });
      });
      logger.debug(MODULE, `Updated friend: ${friendId}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to update friend: ${friendId}`, error);
      return false;
    }
  },

  /**
   * 删除好友
   */
  async deleteFriend(friendId: string): Promise<boolean> {
    try {
      const friendCollection = database.get<FriendModel>('friends');
      const friend = await friendCollection.find(friendId);
      await database.write(async () => {
        await friend.markAsDeleted();
      });
      logger.debug(MODULE, `Deleted friend: ${friendId}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to delete friend: ${friendId}`, error);
      return false;
    }
  },

  /**
   * 获取好友数量
   */
  async getFriendCount(): Promise<number> {
    try {
      const friendCollection = database.get<FriendModel>('friends');
      const count = await friendCollection.query().fetchCount();
      logger.debug(MODULE, `Friend count: ${count}`);
      return count;
    } catch (error) {
      logger.error(MODULE, 'Failed to get friend count', error);
      return 0;
    }
  },
};

/**
 * 世界/avatar 缓存服务
 */
export const worldService = {
  /**
   * 获取所有世界
   */
  async getAllWorlds(): Promise<WorldModel[]> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const worlds = await worldCollection.query(
        Q.sortBy('created_at', Q.desc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${worlds.length} worlds`);
      return worlds;
    } catch (error) {
      logger.error(MODULE, 'Failed to get worlds', error);
      return [];
    }
  },

  /**
   * 获取收藏的世界
   */
  async getFavoriteWorlds(): Promise<WorldModel[]> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const worlds = await worldCollection.query(
        Q.where('is_favorite', true),
        Q.sortBy('name', Q.asc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${worlds.length} favorite worlds`);
      return worlds;
    } catch (error) {
      logger.error(MODULE, 'Failed to get favorite worlds', error);
      return [];
    }
  },

  /**
   * 获取访问过的世界
   */
  async getVisitedWorlds(): Promise<WorldModel[]> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const worlds = await worldCollection.query(
        Q.where('is_visited', true),
        Q.sortBy('last_visited', Q.desc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${worlds.length} visited worlds`);
      return worlds;
    } catch (error) {
      logger.error(MODULE, 'Failed to get visited worlds', error);
      return [];
    }
  },

  /**
   * 根据世界 ID 获取世界
   */
  async getWorldById(worldId: string): Promise<WorldModel | null> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const world = await worldCollection.find(worldId);
      logger.debug(MODULE, `Fetched world: ${worldId}`);
      return world;
    } catch (error) {
      logger.error(MODULE, `Failed to get world by ID: ${worldId}`, error);
      return null;
    }
  },

  /**
   * 添加世界
   */
  async addWorld(world: Partial<WorldModel>): Promise<WorldModel | null> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const newWorld = await database.write(async () => {
        return worldCollection.create((record) => {
          record.worldId = world.worldId || `world_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          record.name = world.name || 'Unknown World';
          record.authorId = world.authorId || 'unknown';
          record.authorName = world.authorName || 'Unknown Author';
          record.description = world.description;
          record.thumbnailUrl = world.thumbnailUrl;
          record.tags = world.tags ? JSON.stringify(world.tags) : undefined;
          record.capacity = world.capacity;
          record.occupants = world.occupants;
          record.isFavorite = world.isFavorite || false;
          record.isVisited = world.isVisited || false;
          record.lastVisited = world.lastVisited;
          record.visitCount = world.visitCount || 0;
          record.createdAt = world.createdAt || Date.now();
          record.updatedAt = world.updatedAt || Date.now();
        });
      });
      logger.debug(MODULE, `Added world: ${newWorld.worldId}`);
      return newWorld;
    } catch (error) {
      logger.error(MODULE, 'Failed to add world', error);
      return null;
    }
  },

  /**
   * 更新世界信息
   */
  async updateWorld(worldId: string, updates: Partial<WorldModel>): Promise<boolean> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const world = await worldCollection.find(worldId);
      await database.write(async () => {
        world.update((record) => {
          if (updates.name !== undefined) record.name = updates.name;
          if (updates.authorId !== undefined) record.authorId = updates.authorId;
          if (updates.authorName !== undefined) record.authorName = updates.authorName;
          if (updates.description !== undefined) record.description = updates.description;
          if (updates.thumbnailUrl !== undefined) record.thumbnailUrl = updates.thumbnailUrl;
          if (updates.tags !== undefined) record.tags = JSON.stringify(updates.tags);
          if (updates.capacity !== undefined) record.capacity = updates.capacity;
          if (updates.occupants !== undefined) record.occupants = updates.occupants;
          if (updates.isFavorite !== undefined) record.isFavorite = updates.isFavorite;
          if (updates.isVisited !== undefined) record.isVisited = updates.isVisited;
          if (updates.lastVisited !== undefined) record.lastVisited = updates.lastVisited;
          if (updates.visitCount !== undefined) record.visitCount = updates.visitCount;
          record.updatedAt = Date.now();
        });
      });
      logger.debug(MODULE, `Updated world: ${worldId}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to update world: ${worldId}`, error);
      return false;
    }
  },

  /**
   * 增加世界访问次数
   */
  async incrementWorldVisitCount(worldId: string): Promise<boolean> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const world = await worldCollection.find(worldId);
      await database.write(async () => {
        world.update((record) => {
          record.visitCount = (record.visitCount || 0) + 1;
          record.lastVisited = Date.now();
          record.isVisited = true;
          record.updatedAt = Date.now();
        });
      });
      logger.debug(MODULE, `Incremented visit count for world: ${worldId}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to increment world visit count: ${worldId}`, error);
      return false;
    }
  },

  /**
   * 删除世界
   */
  async deleteWorld(worldId: string): Promise<boolean> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const world = await worldCollection.find(worldId);
      await database.write(async () => {
        await world.markAsDeleted();
      });
      logger.debug(MODULE, `Deleted world: ${worldId}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to delete world: ${worldId}`, error);
      return false;
    }
  },

  /**
   * 获取世界数量
   */
  async getWorldCount(): Promise<number> {
    try {
      const worldCollection = database.get<WorldModel>('worlds');
      const count = await worldCollection.query().fetchCount();
      logger.debug(MODULE, `World count: ${count}`);
      return count;
    } catch (error) {
      logger.error(MODULE, 'Failed to get world count', error);
      return 0;
    }
  },
};

/**
 * 游戏日志服务
 */
export const gameLogService = {
  /**
   * 获取所有游戏日志
   */
  async getAllGameLogs(): Promise<GameLogModel[]> {
    try {
      const gameLogCollection = database.get<GameLogModel>('game_logs');
      const logs = await gameLogCollection.query(
        Q.sortBy('created_at', Q.desc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${logs.length} game logs`);
      return logs;
    } catch (error) {
      logger.error(MODULE, 'Failed to get game logs', error);
      return [];
    }
  },

  /**
   * 根据级别获取游戏日志
   */
  async getGameLogsBySeverity(severity: string): Promise<GameLogModel[]> {
    try {
      const gameLogCollection = database.get<GameLogModel>('game_logs');
      const logs = await gameLogCollection.query(
        Q.where('severity', severity),
        Q.sortBy('created_at', Q.desc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${logs.length} game logs with severity: ${severity}`);
      return logs;
    } catch (error) {
      logger.error(MODULE, `Failed to get game logs by severity: ${severity}`, error);
      return [];
    }
  },

  /**
   * 根据类型获取游戏日志
   */
  async getGameLogsByType(type: string): Promise<GameLogModel[]> {
    try {
      const gameLogCollection = database.get<GameLogModel>('game_logs');
      const logs = await gameLogCollection.query(
        Q.where('type', type),
        Q.sortBy('created_at', Q.desc)
      ).fetch();
      logger.debug(MODULE, `Fetched ${logs.length} game logs with type: ${type}`);
      return logs;
    } catch (error) {
      logger.error(MODULE, `Failed to get game logs by type: ${type}`, error);
      return [];
    }
  },

  /**
   * 添加游戏日志
   */
  async addGameLog(log: Partial<GameLogModel>): Promise<GameLogModel | null> {
    try {
      const gameLogCollection = database.get<GameLogModel>('game_logs');
      const newLog = await database.write(async () => {
        return gameLogCollection.create((record) => {
          record.logId = log.logId || `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          record.type = log.type || 'unknown';
          record.message = log.message || 'No message provided';
          record.details = log.details ? JSON.stringify(log.details) : undefined;
          record.severity = log.severity || 'info';
          record.source = log.source;
          record.createdAt = log.createdAt || Date.now();
        });
      });
      logger.debug(MODULE, `Added game log: ${newLog.logId}`);
      return newLog;
    } catch (error) {
      logger.error(MODULE, 'Failed to add game log', error);
      return null;
    }
  },

  /**
   * 清空所有游戏日志
   */
  async clearAllGameLogs(): Promise<boolean> {
    try {
      const gameLogCollection = database.get<GameLogModel>('game_logs');
      const logs = await gameLogCollection.query().fetch();
      await database.write(async () => {
        for (const log of logs) {
          await log.markAsDeleted();
        }
      });
      logger.info(MODULE, `Cleared all ${logs.length} game logs`);
      return true;
    } catch (error) {
      logger.error(MODULE, 'Failed to clear all game logs', error);
      return false;
    }
  },

  /**
   * 根据时间范围删除游戏日志
   */
  async deleteGameLogsOlderThan(timestamp: number): Promise<boolean> {
    try {
      const gameLogCollection = database.get<GameLogModel>('game_logs');
      const logs = await gameLogCollection.query(
        where('created_at', lt(timestamp))
      ).fetch();
      await database.write(async () => {
        for (const log of logs) {
          await log.markAsDeleted();
        }
      });
      logger.info(MODULE, `Deleted ${logs.length} game logs older than ${new Date(timestamp).toISOString()}`);
      return true;
    } catch (error) {
      logger.error(MODULE, 'Failed to delete old game logs', error);
      return false;
    }
  },

  /**
   * 获取游戏日志数量
   */
  async getGameLogCount(): Promise<number> {
    try {
      const gameLogCollection = database.get<GameLogModel>('game_logs');
      const count = await gameLogCollection.query().fetchCount();
      logger.debug(MODULE, `Game log count: ${count}`);
      return count;
    } catch (error) {
      logger.error(MODULE, 'Failed to get game log count', error);
      return 0;
    }
  },
};

/**
 * 统计数据服务
 */
export const statisticsService = {
  /**
   * 获取所有统计数据
   */
  async getAllStatistics(): Promise<StatisticsModel[]> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stats = await statisticsCollection.query().fetch();
      logger.debug(MODULE, `Fetched ${stats.length} statistics`);
      return stats;
    } catch (error) {
      logger.error(MODULE, 'Failed to get statistics', error);
      return [];
    }
  },

  /**
   * 根据类型获取统计数据
   */
  async getStatisticsByType(type: string): Promise<StatisticsModel[]> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stats = await statisticsCollection.query(
        Q.where('type', type)
      ).fetch();
      logger.debug(MODULE, `Fetched ${stats.length} statistics with type: ${type}`);
      return stats;
    } catch (error) {
      logger.error(MODULE, `Failed to get statistics by type: ${type}`, error);
      return [];
    }
  },

  /**
   * 根据类别获取统计数据
   */
  async getStatisticsByCategory(category: string): Promise<StatisticsModel[]> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stats = await statisticsCollection.query(
        Q.where('category', category)
      ).fetch();
      logger.debug(MODULE, `Fetched ${stats.length} statistics with category: ${category}`);
      return stats;
    } catch (error) {
      logger.error(MODULE, `Failed to get statistics by category: ${category}`, error);
      return [];
    }
  },

  /**
   * 根据周期获取统计数据
   */
  async getStatisticsByPeriod(period: string): Promise<StatisticsModel[]> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stats = await statisticsCollection.query(
        Q.where('period', period)
      ).fetch();
      logger.debug(MODULE, `Fetched ${stats.length} statistics with period: ${period}`);
      return stats;
    } catch (error) {
      logger.error(MODULE, `Failed to get statistics by period: ${period}`, error);
      return [];
    }
  },

  /**
   * 获取或创建统计数据
   */
  async getOrCreateStat(statId: string, defaults: Partial<StatisticsModel> = {}): Promise<StatisticsModel> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const existingStat = await statisticsCollection.find(statId).catch(() => null);

      if (existingStat) {
        logger.debug(MODULE, `Found existing stat: ${statId}`);
        return existingStat;
      }

      const newStat = await database.write(async () => {
        return statisticsCollection.create((record) => {
          record.statId = statId;
          record.type = defaults.type || 'unknown';
          record.value = defaults.value || 0;
          record.stringValue = defaults.stringValue;
          record.category = defaults.category;
          record.period = defaults.period;
          record.createdAt = defaults.createdAt || Date.now();
          record.updatedAt = defaults.updatedAt || Date.now();
        });
      });
      logger.debug(MODULE, `Created new stat: ${statId}`);
      return newStat;
    } catch (error) {
      logger.error(MODULE, `Failed to get or create stat: ${statId}`, error);
      throw error;
    }
  },

  /**
   * 更新统计数据值
   */
  async updateStatValue(statId: string, value: number): Promise<boolean> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stat = await statisticsCollection.find(statId);
      await database.write(async () => {
        stat.update((record) => {
          record.value = value;
          record.updatedAt = Date.now();
        });
      });
      logger.debug(MODULE, `Updated stat value: ${statId} = ${value}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to update stat value: ${statId}`, error);
      return false;
    }
  },

  /**
   * 增加统计数据值
   */
  async incrementStatValue(statId: string, increment: number = 1): Promise<boolean> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stat = await statisticsCollection.find(statId);
      await database.write(async () => {
        stat.update((record) => {
          record.value = (record.value || 0) + increment;
          record.updatedAt = Date.now();
        });
      });
      logger.debug(MODULE, `Incremented stat value: ${statId} += ${increment}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to increment stat value: ${statId}`, error);
      return false;
    }
  },

  /**
   * 重置统计数据值
   */
  async resetStatValue(statId: string, defaultValue: number = 0): Promise<boolean> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stat = await statisticsCollection.find(statId);
      await database.write(async () => {
        stat.update((record) => {
          record.value = defaultValue;
          record.updatedAt = Date.now();
        });
      });
      logger.debug(MODULE, `Reset stat value: ${statId} = ${defaultValue}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to reset stat value: ${statId}`, error);
      return false;
    }
  },

  /**
   * 删除统计数据
   */
  async deleteStat(statId: string): Promise<boolean> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stat = await statisticsCollection.find(statId);
      await database.write(async () => {
        await stat.markAsDeleted();
      });
      logger.debug(MODULE, `Deleted stat: ${statId}`);
      return true;
    } catch (error) {
      logger.error(MODULE, `Failed to delete stat: ${statId}`, error);
      return false;
    }
  },

  /**
   * 清空所有统计数据
   */
  async clearAllStatistics(): Promise<boolean> {
    try {
      const statisticsCollection = database.get<StatisticsModel>('statistics');
      const stats = await statisticsCollection.query().fetch();
      await database.write(async () => {
        for (const stat of stats) {
          await stat.markAsDeleted();
        }
      });
      logger.info(MODULE, `Cleared all ${stats.length} statistics`);
      return true;
    } catch (error) {
      logger.error(MODULE, 'Failed to clear all statistics', error);
      return false;
    }
  },
};

// 导出所有数据库服务
export default {
  feedService,
  friendService,
  worldService,
  gameLogService,
  statisticsService,
};
