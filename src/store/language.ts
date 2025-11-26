/**
 * 语言状态管理
 *
 * 管理应用的语言切换
 */
import {MMKV} from 'react-native-mmkv';

import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';

import i18n, {type SupportedLanguage} from '@/i18n';

const storage = new MMKV({
  id: 'language-storage',
});

const zustandStorage = {
  getItem: (name: string) => {
    const value = storage.getString(name);
    return value ?? null;
  },
  setItem: (name: string, value: string) => {
    storage.set(name, value);
  },
  removeItem: (name: string) => {
    storage.delete(name);
  },
};

interface LanguageState {
  /**
   * 当前语言代码
   */
  language: SupportedLanguage;

  /**
   * 设置语言
   */
  setLanguage: (lang: SupportedLanguage) => void;

  /**
   * 获取当前语言名称
   */
  getLanguageName: () => string;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      // 初始语言使用 i18n 已经初始化的值（已从 MMKV 读取）
      language: (i18n.language as SupportedLanguage) || 'zh-CN',

      setLanguage: (lang: SupportedLanguage) => {
        i18n.changeLanguage(lang);
        set({language: lang});
      },

      getLanguageName: () => {
        const lang = get().language;
        return i18n.t(`settings.languages.${lang}`);
      },
    }),
    {
      name: 'language-storage',
      storage: createJSONStorage(() => zustandStorage),
      // 当从持久化存储中恢复状态后，确保 i18n 与 zustand 同步
      onRehydrateStorage: () => (state) => {
        if (state && state.language && state.language !== i18n.language) {
          console.log('[LanguageStore] Syncing rehydrated language to i18n:', state.language);
          i18n.changeLanguage(state.language);
        }
      },
    },
  ),
);
