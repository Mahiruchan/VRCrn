import {api} from '@/services/api';
import type {Friend} from '@/types/friend';

export interface GetFriendsParams {
  offset?: number;
  n?: number;
  offline?: boolean;
}

export async function getFriends(
  params: GetFriendsParams = {n: 50, offset: 0},
) {
  const res = await api.get<Friend[]>('/auth/user/friends', {params});
  return res.data;
}

export async function sendFriendRequest(userId: string) {
  const res = await api.post(`/user/${userId}/friendRequest`);
  return res.data;
}

export async function cancelFriendRequest(userId: string) {
  const res = await api.delete(`/user/${userId}/friendRequest`);
  return res.data;
}

export async function deleteFriend(userId: string) {
  const res = await api.delete(`/auth/user/friends/${userId}`);
  return res.data;
}

export async function getFriendStatus(userId: string) {
  const res = await api.get(`/user/${userId}/friendStatus`);
  return res.data;
}

export interface DeleteHiddenFriendRequestParams {
  // VRChat API 支持通过 data 携带 body，用以删除隐藏的请求，这里按常见结构定义
  // 由于后端未提供完整文档，使用宽松的记录结构，避免 any
  [key: string]: string | number | boolean | null;
}

export async function deleteHiddenFriendRequest(
  userId: string,
  params: DeleteHiddenFriendRequestParams,
) {
  const res = await api.delete(`/user/${userId}/friendRequest`, {data: params});
  return res.data;
}
