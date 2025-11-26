import type {AxiosResponse} from 'axios';

import { api as apiClient } from '@/services/api';
import type {User} from '@/store/user';

import type {World} from './world';

/**
 * 搜索用户
 */
export const searchUsers = async (params: {
  search?: string;
  n?: number;
  offset?: number;
}): Promise<User[]> => {
  const response: AxiosResponse<User[]> = await apiClient.get('/users', {
    params,
  });
  return response.data;
};

/**
 * 根据用户名搜索用户
 */
export const searchUsersByName = async (
  displayName: string,
): Promise<User[]> => {
  const response: AxiosResponse<User[]> = await apiClient.get(
    `/users/${displayName}/name`,
  );
  return response.data;
};

/**
 * 搜索世界
 */
export const searchContent = async (params: {
  search: string;
  n?: number;
  offset?: number;
}): Promise<{users: User[]; worlds: World[]}> => {
  const [users, worlds] = await Promise.all([
    searchUsers(params),
    apiClient
      .get<World[]>('/worlds', {params})
      .then(res => res.data)
      .catch(() => []),
  ]);

  return {users, worlds};
};
