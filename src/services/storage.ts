/**
 * 统一存储管理服务
 * 
 * 管理所有 MMKV 实例，提供 Zustand 存储适配器
 */

import {MMKV} from 'react-native-mmkv';

import type {StateStorage} from 'zustand/middleware';

import {logger} from '@/utils/logger';

const MODULE = 'StorageManager';

/**
 * 存储管理器
 */
export class StorageManager {
  private static instances: Map<string, MMKV> = new Map();

  /**
   * 获取或创建 MMKV 实例
   */
  static getInstance(id: string = 'default'): MMKV {
    if (!this.instances.has(id)) {
      logger.debug(MODULE, `Creating MMKV instance: ${id}`);
      this.instances.set(id, new MMKV({id}));
    }
    return this.instances.get(id)!;
  }

  /**
   * 创建 Zustand 存储适配器
   * 
   * @param id MMKV 实例 ID，默认为 'default'
   * @returns Zustand StateStorage 适配器
   */
  static createZustandStorage(id: string = 'default'): StateStorage {
    const storage = this.getInstance(id);

    return {
      getItem: (name: string): string | null => {
        try {
          const value = storage.getString(name);
          logger.debug(MODULE, `Get item: ${name} from storage: ${id}`);
          return value ?? null;
        } catch (error) {
          logger.error(MODULE, `Failed to get item: ${name}`, error);
          return null;
        }
      },

      setItem: (name: string, value: string): void => {
        try {
          storage.set(name, value);
          logger.debug(MODULE, `Set item: ${name} to storage: ${id}`);
        } catch (error) {
          logger.error(MODULE, `Failed to set item: ${name}`, error);
        }
      },

      removeItem: (name: string): void => {
        try {
          storage.delete(name);
          logger.debug(MODULE, `Remove item: ${name} from storage: ${id}`);
        } catch (error) {
          logger.error(MODULE, `Failed to remove item: ${name}`, error);
        }
      },
    };
  }

  /**
   * 清空指定存储实例
   */
  static clearStorage(id: string = 'default'): void {
    try {
      const storage = this.getInstance(id);
      storage.clearAll();
      logger.info(MODULE, `Cleared storage: ${id}`);
    } catch (error) {
      logger.error(MODULE, `Failed to clear storage: ${id}`, error);
    }
  }

  /**
   * 获取存储实例的所有键
   */
  static getAllKeys(id: string = 'default'): string[] {
    try {
      const storage = this.getInstance(id);
      return storage.getAllKeys();
    } catch (error) {
      logger.error(MODULE, `Failed to get all keys from storage: ${id}`, error);
      return [];
    }
  }

  /**
   * 检查键是否存在
   */
  static contains(id: string, key: string): boolean {
    try {
      const storage = this.getInstance(id);
      return storage.contains(key);
    } catch (error) {
      logger.error(
        MODULE,
        `Failed to check if key exists: ${key} in storage: ${id}`,
        error,
      );
      return false;
    }
  }

  /**
   * 获取存储使用情况（仅 Android）
   */
  static getSize(id: string = 'default'): number | null {
    try {
      const storage = this.getInstance(id);
      // MMKV 的 size 属性仅在 Android 上可用，部分类型定义未暴露，使用可选访问
      const size = (storage as unknown as {size?: number}).size;
      return typeof size === 'number' ? size : null;
    } catch (error) {
      logger.error(MODULE, `Failed to get storage size: ${id}`, error);
      return null;
    }
  }
}

// 导出常用的存储实例
export const defaultStorage = StorageManager.getInstance('default');
export const authStorage = StorageManager.getInstance('auth');
export const friendStorage = StorageManager.getInstance('friends');
export const userStorage = StorageManager.getInstance('user');
export const feedStorage = StorageManager.getInstance('feed');
export const notificationStorage = StorageManager.getInstance('notifications');

// 导出工厂函数
export const createZustandStorage = StorageManager.createZustandStorage;

// 导出管理器类
// export default StorageManager;
