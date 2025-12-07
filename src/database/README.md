# 数据库架构文档

## 概述

VRCrn项目使用 **WatermelonDB** 替代 MMKV 作为主要数据存储方案，为Feed历史、游戏日志、好友历史、世界/avatar缓存、统计数据等提供无限数据存储能力。

## 架构选择

### 为什么选择 WatermelonDB？

1. **无限数据存储**：
   - 基于 SQLite 实现，理论上存储容量无限制
   - 适合需要长期保存大量历史数据的应用场景

2. **性能优化**：
   - 使用 WAL (Write-Ahead Logging) 模式提高写入性能
   - 支持高效的查询操作和索引优化
   - 提供延迟加载和增量查询功能

3. **数据结构灵活性**：
   - 支持关系型数据库结构，适合复杂数据模型
   - 提供迁移机制，方便数据结构演进
   - 支持复杂查询和数据关联

4. **React Native 友好**：
   - 专为 React Native 优化设计
   - 提供 React hooks 支持
   - 支持实时数据更新和 UI 自动刷新

## 数据库结构

### 数据模型

```mermaid
erDiagram
    FEED_ITEMS ||--|| USERS : authored_by
    FRIENDS ||--|| USERS : friend_of
    WORLDS ||--|| USERS : created_by
    GAME_LOGS ||--|| USERS : generated_by
    STATISTICS ||--|| USERS : recorded_for

    FEED_ITEMS {
        string feed_id PK
        string type
        string author_id FK
        string author_name
        string content
        string location
        string world_id FK
        string world_name
        string thumbnail_url
        boolean is_favorite
        boolean is_read
        number created_at
        number updated_at
    }

    FRIENDS {
        string friend_id PK
        string display_name
        string username
        string status
        string bio
        string avatar_url
        string location
        number last_login
        boolean is_online
        boolean is_favorite
        number created_at
        number updated_at
    }

    WORLDS {
        string world_id PK
        string name
        string author_id FK
        string author_name
        string description
        string thumbnail_url
        string tags
        number capacity
        number occupants
        boolean is_favorite
        boolean is_visited
        number last_visited
        number visit_count
        number created_at
        number updated_at
    }

    GAME_LOGS {
        string log_id PK
        string type
        string message
        string details
        string severity
        string source
        number created_at
    }

    STATISTICS {
        string stat_id PK
        string type
        number value
        string string_value
        string category
        string period
        number created_at
        number updated_at
    }
```

## 数据迁移策略

### 迁移流程

```mermaid
flowchart TD
    A[应用启动] --> B{检查迁移标记}
    B -->|已迁移| C[使用 WatermelonDB]
    B -->|未迁移| D[检查 MMKV 数据]
    D -->|有数据| E[执行数据迁移]
    D -->|无数据| C
    E --> F[标记迁移完成]
    F --> C
```

### 迁移规则

1. **Feed 数据迁移**：
   - MMKV key: `feed_*`
   - 迁移到 `feed_items` 表

2. **好友数据迁移**：
   - MMKV key: `friends_*`
   - 迁移到 `friends` 表

3. **世界数据迁移**：
   - MMKV key: `world_*`
   - 迁移到 `worlds` 表

4. **游戏日志迁移**：
   - MMKV key: `game_log_*`
   - 迁移到 `game_logs` 表

5. **统计数据迁移**：
   - MMKV key: `stat_*`
   - 迁移到 `statistics` 表

## API 设计

### 数据库服务 API

```typescript
// 数据库服务层
export const feedService = {
  getAllFeedItems(): Promise<FeedItemModel[]>;
  getUnreadFeedItems(): Promise<FeedItemModel[]>;
  getFavoriteFeedItems(): Promise<FeedItemModel[]>;
  addFeedItem(item: Partial<FeedItemModel>): Promise<FeedItemModel | null>;
  updateFeedItem(feedId: string, updates: Partial<FeedItemModel>): Promise<boolean>;
  deleteFeedItem(feedId: string): Promise<boolean>;
  clearAllFeedItems(): Promise<boolean>;
  getFeedItemCount(): Promise<number>;
};

// 其他服务（好友、世界、游戏日志、统计数据）的 API 结构类似
```

### 迁移服务 API

```typescript
// 数据迁移服务
export const migrationService = {
  needsMigration(): Promise<boolean>;
  migrate(): Promise<MigrationResult>;
  cleanupMMKVData(): Promise<boolean>;
  resetMigrationStatus(): Promise<boolean>;
};
```

## 性能优化

### 查询优化

1. **索引策略**：
   - 在常用查询字段上创建索引
   - 如：feed_items.created_at, friends.is_online, worlds.is_favorite

2. **分页查询**：
   - 对大量数据使用分页查询
   - 避免一次性加载所有数据到内存

3. **查询缓存**：
   - 对频繁查询的结果进行缓存
   - 如：好友列表、最近访问的世界等

### 写入优化

1. **批量操作**：
   - 对多个相似的写入操作使用批量处理
   - 减少数据库事务开销

2. **异步写入**：
   - 将非关键数据的写入操作异步化
   - 避免阻塞主线程

### 数据库维护

1. **定期清理**：
   - 定期清理过期的游戏日志数据
   - 优化数据库文件大小和性能

2. **数据压缩**：
   - 对大文本数据进行压缩存储
   - 如：feed 内容、世界描述等

## 数据安全

### 数据加密

1. **数据库级加密**：
   - 可以配置 SQLite 数据库加密
   - 保护敏感数据不被非法访问

2. **字段级加密**：
   - 对特别敏感的字段进行单独加密
   - 如：用户个人信息、聊天记录等

### 数据备份

1. **自动备份**：
   - 实现定期自动备份数据库文件
   - 支持备份到云端或本地存储

2. **手动备份**：
   - 提供用户界面让用户手动触发备份
   - 支持将备份文件导出到其他设备

## 监控和错误处理

### 数据库监控

1. **性能监控**：
   - 监控数据库查询性能和响应时间
   - 识别慢查询和性能瓶颈

2. **资源监控**：
   - 监控数据库文件大小和增长趋势
   - 监控内存使用情况和磁盘 I/O

### 错误处理

1. **异常捕获**：
   - 对所有数据库操作进行异常捕获
   - 提供详细的错误日志和错误信息

2. **重试机制**：
   - 对某些可恢复的错误提供重试机制
   - 如：数据库锁定、网络异常等

3. **降级策略**：
   - 当数据库出现严重错误时，提供降级策略
   - 如：使用内存缓存代替数据库存储

## 扩展计划

### 未来改进

1. **数据同步**：
   - 实现多设备间的数据同步
   - 支持离线数据同步和冲突解决

2. **数据可视化**：
   - 提供数据可视化界面，展示用户行为和统计数据
   - 支持数据导出和分析

3. **性能优化**：
   - 进一步优化数据库性能和响应时间
   - 支持更复杂的查询和数据处理操作

4. **数据安全**：
   - 增强数据加密和安全防护措施
   - 支持 GDPR 等数据保护法规要求

## 总结

WatermelonDB 为 VRCrn 项目提供了一个强大而灵活的数据库解决方案，解决了 MMKV 在长期存储大量历史数据方面的限制。通过合理的数据模型设计、性能优化和错误处理机制，可以确保应用在处理大量数据时仍能保持良好的性能和用户体验。
