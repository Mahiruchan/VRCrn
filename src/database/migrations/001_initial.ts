/**
 * 数据库初始迁移脚本
 */

import { schemaMigrations } from '@nozbe/watermelondb/Schema/migrations';

export default schemaMigrations({
  migrations: [
    // 版本 1 - 初始版本
    {
      toVersion: 1,
      steps: [
        // 这里可以添加初始数据或额外的数据库操作
        // 例如：创建索引、插入默认数据等
      ],
    },
  ],
});
