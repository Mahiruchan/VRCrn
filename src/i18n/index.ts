/**
 * 国际化配置
 *
 * 支持中英文切换，默认语言跟随系统
 */
import {initReactI18next} from 'react-i18next';

import {NativeModules, Platform} from 'react-native';
import {MMKV} from 'react-native-mmkv';

import i18n from 'i18next';

import enUS from '@/locales/en-US.json';
import zhCN from '@/locales/zh-CN.json';

// 创建语言存储实例（与 language.ts 使用相同的 storage）
const languageStorage = new MMKV({
  id: 'language-storage',
});

// 获取设备语言
const getDeviceLanguage = (): string => {
  const locale =
    Platform.OS === 'ios'
      ? NativeModules.SettingsManager?.settings?.AppleLocale ||
        NativeModules.SettingsManager?.settings?.AppleLanguages[0]
      : NativeModules.I18nManager?.localeIdentifier;

  // 处理语言代码格式
  if (!locale) return 'en-US';

  // 转换为我们支持的语言代码
  if (locale.startsWith('zh')) {
    return 'zh-CN';
  }

  return 'en-US';
};

// 获取初始语言：优先使用保存的设置，否则使用设备语言
const getInitialLanguage = (): string => {
  try {
    // 从 MMKV 读取保存的语言设置（zustand persist 格式）
    const savedLanguageState = languageStorage.getString('language-storage');
    if (savedLanguageState) {
      const parsed = JSON.parse(savedLanguageState);
      const savedLanguage = parsed?.state?.language;
      if (savedLanguage === 'zh-CN' || savedLanguage === 'en-US') {
        console.log('[i18n] Using saved language:', savedLanguage);
        return savedLanguage;
      }
    }
  } catch (error) {
    console.warn('[i18n] Failed to read saved language:', error);
  }

  // 如果没有保存的设置，使用设备语言
  const deviceLang = getDeviceLanguage();
  console.log('[i18n] Using device language:', deviceLang);
  return deviceLang;
};

// 资源配置
const resources = {
  'en-US': {
    translation: enUS,
  },
  'zh-CN': {
    translation: zhCN,
  },
};

// 初始化i18n（优先使用保存的语言设置）
i18n.use(initReactI18next).init({
  resources,
  lng: getInitialLanguage(), // 优先读取保存的设置，确保与用户选择一致
  fallbackLng: 'en-US',
  compatibilityJSON: 'v4',
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;

export const supportedLanguages = [
  {code: 'zh-CN', name: 'Simplified Chinese'},
  {code: 'en-US', name: 'English'},
] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number]['code'];
