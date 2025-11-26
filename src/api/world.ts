import type {AxiosResponse} from 'axios';

import { api as apiClient } from '@/services/api';

export interface World {
  id: string;
  name: string;
  description: string;
  authorId: string;
  authorName: string;
  capacity: number;
  recommendedCapacity: number;
  imageUrl: string;
  thumbnailImageUrl: string;
  releaseStatus: string;
  organization: string;
  tags: string[];
  favorites: number;
  visits: number;
  popularity: number;
  heat: number;
  publicationDate: string;
  labsPublicationDate: string;
  created_at: string;
  updated_at: string;
  version: number;
  unityPackages: Array<{
    id: string;
    assetUrl: string;
    platform: string;
  }>;
}

export interface WorldInstance {
  id: string;
  location: string;
  instanceId: string;
  name: string;
  worldId: string;
  type: string;
  ownerId: string;
  tags: string[];
  active: boolean;
  full: boolean;
  playerCount: number;
  capacity: number;
  platforms: {
    android: number;
    standalonewindows: number;
  };
}

export interface FavoriteWorld {
  id: string;
  favoriteId: string;
  type: 'world';
  favoriteGroup: string;
  tags: string[];
}

/**
 * 搜索世界
 */
export const searchWorlds = async (params: {
  search?: string;
  featured?: boolean;
  sort?: 'popularity' | 'heat' | 'trust' | 'shuffle' | 'favorites' | 'reportScore';
  user?: 'me' | 'friends';
  userId?: string;
  n?: number;
  offset?: number;
  order?: 'ascending' | 'descending';
  releaseStatus?: 'public' | 'private' | 'all';
  tag?: string;
}): Promise<World[]> => {
  const response: AxiosResponse<World[]> = await apiClient.get('/worlds', {
    params,
  });
  return response.data;
};

/**
 * 获取世界详情
 */
export const getWorldById = async (worldId: string): Promise<World> => {
  const response: AxiosResponse<World> = await apiClient.get(
    `/worlds/${worldId}`,
  );
  return response.data;
};

/**
 * 获取世界实例
 */
export const getWorldInstance = async (
  worldId: string,
  instanceId: string,
): Promise<WorldInstance> => {
  const response: AxiosResponse<WorldInstance> = await apiClient.get(
    `/worlds/${worldId}/${instanceId}`,
  );
  return response.data;
};

/**
 * 获取收藏的世界
 */
export const getFavoriteWorlds = async (params?: {
  n?: number;
  offset?: number;
  tag?: string;
}): Promise<FavoriteWorld[]> => {
  const response: AxiosResponse<FavoriteWorld[]> = await apiClient.get(
    '/favorites',
    {
      params: {
        type: 'world',
        ...params,
      },
    },
  );
  return response.data;
};

/**
 * 添加世界到收藏
 */
export const addFavoriteWorld = async (params: {
  type: 'world';
  favoriteId: string;
  tags: string[];
}): Promise<FavoriteWorld> => {
  const response: AxiosResponse<FavoriteWorld> = await apiClient.post(
    '/favorites',
    params,
  );
  return response.data;
};

/**
 * 移除收藏的世界
 */
export const removeFavoriteWorld = async (
  favoriteId: string,
): Promise<void> => {
  await apiClient.delete(`/favorites/${favoriteId}`);
};

/**
 * 获取最近访问的世界
 */
export const getRecentWorlds = async (params?: {
  n?: number;
  offset?: number;
}): Promise<World[]> => {
  const response: AxiosResponse<World[]> = await apiClient.get(
    '/worlds/recent',
    {params},
  );
  return response.data;
};
