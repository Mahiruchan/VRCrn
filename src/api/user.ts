import { api } from '@/services/api';

export interface UpdateUserPayload {
  displayName?: string;
  status?: string;
  statusDescription?: string;
  bio?: string;
  bioLinks?: string[];
  allowAvatarCopying?: boolean;
  pronouns?: string;
}

export async function getCurrentUser() {
  const {data} = await api.get('/auth/user');
  return data;
}

export async function getUser(userId: string) {
  const {data} = await api.get(`/users/${userId}`);
  return data;
}

export async function updateUser(userId: string, payload: UpdateUserPayload) {
  const {data} = await api.put(`/users/${userId}`, payload);
  return data;
}
