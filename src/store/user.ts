import {create} from 'zustand';

import {getUser} from '@/api/user';
import i18n from '@/i18n';

export interface User {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  bioLinks: string[];
  currentAvatarImageUrl: string;
  currentAvatarThumbnailImageUrl: string;
  userIcon: string;
  profilePicOverride: string;
  status: string;
  statusDescription: string;
  state: string;
  tags: string[];
  developerType: string;
  last_login: string;
  last_platform: string;
  allowAvatarCopying: boolean;
  isFriend: boolean;
  friendKey: string;
  location: string;
  worldId: string;
  instanceId: string;
  date_joined: string;
}

interface UserState {
  currentUser: User | null;
  loading: boolean;
  error: string | null;

  // Actions
  fetchUserById: (userId: string) => Promise<void>;
  setUser: (user: User) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  currentUser: null,
  loading: false,
  error: null,
};

export const useUserStore = create<UserState>((set) => ({
  ...initialState,

  fetchUserById: async (userId: string) => {
    set({loading: true, error: null});
    try {
      // 调用正确的API获取指定用户信息
      const user = await getUser(userId);
      set({currentUser: user, loading: false});
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : i18n.t('errors.user.fetch_user_info_failed'),
        loading: false,
      });
    }
  },

  setUser: (user: User) => {
    set({currentUser: user});
  },

  clearError: () => set({error: null}),

  reset: () => set(initialState),
}));
