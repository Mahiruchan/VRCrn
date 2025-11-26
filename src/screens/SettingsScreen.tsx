import React, {useCallback, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {Alert, ScrollView, StyleSheet, View} from 'react-native';
import {
  Button,
  Dialog,
  Divider,
  List,
  Portal,
  RadioButton,
  Switch,
  Text,
  useTheme,
} from 'react-native-paper';

import {logout as apiLogout} from '@/api/auth';
import {type SupportedLanguage, supportedLanguages} from '@/i18n';
import {websocketService} from '@/services/websocket';
import {useAuthStore} from '@/store/auth';
import {useFeedStore} from '@/store/feed';
import {useLanguageStore} from '@/store/language';
import {type ThemeMode, useThemeStore} from '@/store/theme';
import type {SettingsScreenNavigationProp} from '@/types/navigation';
import {logger} from '@/utils/logger';

const MODULE = 'SettingsScreen';

// 顶层稳定的图标渲染函数，避免在渲染期间定义组件
const leftAccount = (props: any) => <List.Icon {...props} icon="account" />;
const leftLogin = (props: any) => <List.Icon {...props} icon="login" />;
const leftPalette = (props: any) => <List.Icon {...props} icon="palette" />;
const leftTranslate = (props: any) => <List.Icon {...props} icon="translate" />;
const leftBell = (props: any) => <List.Icon {...props} icon="bell" />;
const leftStar = (props: any) => <List.Icon {...props} icon="star" />;
const leftDeleteSweep = (props: any) => (
  <List.Icon {...props} icon="delete-sweep" />
);
const leftInfoOutline = (props: any) => (
  <List.Icon {...props} icon="information-outline" />
);
const leftFileDocumentOutline = (props: any) => (
  <List.Icon {...props} icon="file-document-outline" />
);
const rightChevron = (props: any) => (
  <List.Icon {...props} icon="chevron-right" />
);

export default function SettingsScreen({
  navigation,
}: {
  navigation: SettingsScreenNavigationProp;
}) {
  const {t} = useTranslation();
  const theme = useTheme();
  const {logout: storeLogout} = useAuthStore();
  const {mode: themeMode, setMode: setThemeMode} = useThemeStore();
  const {language, setLanguage} = useLanguageStore();

  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [languageDialogVisible, setLanguageDialogVisible] = useState(false);
  const [themeDialogVisible, setThemeDialogVisible] = useState(false);

  // 从 feed store 读取通知开关及仅收藏好友开关
  const {
    notificationsEnabled,
    setNotificationsEnabled,
    notificationsFavoritesOnly,
    setNotificationsFavoritesOnly,
  } = useFeedStore();

  const [autoLogin, setAutoLogin] = useState(true);

  // 右侧稳定渲染函数：自动登录开关
  const renderAutoLoginRight = useCallback(
    (props: any) => (
      <Switch {...props} value={autoLogin} onValueChange={setAutoLogin} />
    ),
    [autoLogin],
  );

  // 右侧稳定渲染函数：推送通知开关
  const renderNotificationsEnabledRight = useCallback(
    (props: any) => (
      <Switch
        {...props}
        value={notificationsEnabled}
        onValueChange={setNotificationsEnabled}
      />
    ),
    [notificationsEnabled, setNotificationsEnabled],
  );

  // 右侧稳定渲染函数：仅收藏好友通知开关
  const renderNotificationsFavoritesOnlyRight = useCallback(
    (props: any) => (
      <Switch
        {...props}
        value={notificationsFavoritesOnly}
        onValueChange={setNotificationsFavoritesOnly}
      />
    ),
    [notificationsFavoritesOnly, setNotificationsFavoritesOnly],
  );

  const handleLogout = async () => {
    setLogoutDialogVisible(false);

    try {
      // 断开 WebSocket
      websocketService.disconnect();

      // 调用 API 退出登录
      await apiLogout();

      // 清除本地状态
      storeLogout();

      // 不需要手动跳转，导航会根据认证状态自动更新
      Alert.alert(t('common.success'), t('auth.logout_success'), [
        {text: t('common.confirm')},
      ]);
    } catch (error) {
      logger.error(MODULE, 'Logout error', error);
      Alert.alert(t('common.error'), t('auth.failed_retry'), [
        {text: t('common.confirm')},
      ]);
    }
  };

  const clearCache = () => {
    Alert.alert(t('settings.clear_cache'), t('settings.cache_cleared'), [
      {text: t('common.confirm')},
    ]);
  };

  const getThemeLabel = (mode: ThemeMode) => {
    return t(`settings.theme_mode.${mode}`);
  };

  const getLanguageLabel = (lang: SupportedLanguage) => {
    return t(`settings.languages.${lang}`);
  };

  const handleThemeChange = (value: string) => {
    setThemeMode(value as ThemeMode);
    setThemeDialogVisible(false);
  };

  const handleLanguageChange = (value: string) => {
    setLanguage(value as SupportedLanguage);
    setLanguageDialogVisible(false);
  };

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {/* 账号设置 */}
      <List.Section>
        <List.Subheader>{t('settings.account')}</List.Subheader>
        <List.Item
          title={t('profile.title')}
          description={t('settings.view_and_edit_profile')}
          left={leftAccount}
          right={rightChevron}
          onPress={() => navigation.navigate('MyProfile')}
        />
        <Divider />
        <List.Item
          title={t('settings.auto_login')}
          description={
            autoLogin ? t('settings.enabled') : t('settings.disabled')
          }
          left={leftLogin}
          right={renderAutoLoginRight}
        />
      </List.Section>

      <Divider />

      {/* 外观设置 */}
      <List.Section>
        <List.Subheader>{t('settings.appearance')}</List.Subheader>
        <List.Item
          title={t('settings.theme')}
          description={getThemeLabel(themeMode)}
          left={leftPalette}
          right={rightChevron}
          onPress={() => setThemeDialogVisible(true)}
        />
        <Divider />
        <List.Item
          title={t('settings.language')}
          description={getLanguageLabel(language)}
          left={leftTranslate}
          right={rightChevron}
          onPress={() => setLanguageDialogVisible(true)}
        />
      </List.Section>

      <Divider />

      {/* 通知设置 */}
      <List.Section>
        <List.Subheader>{t('settings.notifications')}</List.Subheader>
        <List.Item
          title={t('settings.push_notifications')}
          description={
            notificationsEnabled
              ? t('settings.enabled')
              : t('settings.disabled')
          }
          left={leftBell}
          right={renderNotificationsEnabledRight}
        />
        <Divider />
        <List.Item
          title={t('settings.favorites_only_notifications')}
          description={
            notificationsFavoritesOnly
              ? t('settings.favorites_only')
              : t('settings.all_friends')
          }
          left={leftStar}
          right={renderNotificationsFavoritesOnlyRight}
        />
      </List.Section>

      <Divider />

      {/* 数据和存储 */}
      <List.Section>
        <List.Subheader>{t('settings.data_storage')}</List.Subheader>
        <List.Item
          title={t('settings.clear_cache')}
          description={t('settings.clear_cache_desc')}
          left={leftDeleteSweep}
          onPress={clearCache}
        />
      </List.Section>

      <Divider />

      {/* 关于 */}
      <List.Section>
        <List.Subheader>{t('settings.about')}</List.Subheader>
        <List.Item
          title={t('settings.version')}
          description="v0.0.1"
          left={leftInfoOutline}
        />
        <Divider />
        <List.Item
          title={t('settings.open_source')}
          left={leftFileDocumentOutline}
          right={rightChevron}
        />
        <Divider />
        <List.Item
          title={t('settings.github')}
          description={t('settings.view_source_code')}
          left={leftFileDocumentOutline}
          right={rightChevron}
        />
      </List.Section>

      {/* 退出登录 */}
      <View style={styles.logoutContainer}>
        <Button
          mode="contained"
          icon="logout"
          onPress={() => setLogoutDialogVisible(true)}
          buttonColor={theme.colors.error}
          style={styles.logoutButton}>
          {t('auth.logout')}
        </Button>
      </View>

      {/* 退出确认对话框 */}
      <Portal>
        <Dialog
          visible={logoutDialogVisible}
          onDismiss={() => setLogoutDialogVisible(false)}>
          <Dialog.Icon icon="logout" />
          <Dialog.Title>{t('auth.logout_title')}</Dialog.Title>
          <Dialog.Content>
            <Text>{t('auth.logout_confirm')}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLogoutDialogVisible(false)}>
              {t('common.cancel')}
            </Button>
            <Button onPress={handleLogout}>{t('common.confirm')}</Button>
          </Dialog.Actions>
        </Dialog>

        {/* 语言选择对话框 */}
        <Dialog
          visible={languageDialogVisible}
          onDismiss={() => setLanguageDialogVisible(false)}>
          <Dialog.Title>{t('settings.language')}</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group
              onValueChange={handleLanguageChange}
              value={language}>
              {supportedLanguages.map(lang => (
                <RadioButton.Item
                  key={lang.code}
                  label={lang.name}
                  value={lang.code}
                />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLanguageDialogVisible(false)}>
              {t('common.cancel')}
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* 主题选择对话框 */}
        <Dialog
          visible={themeDialogVisible}
          onDismiss={() => setThemeDialogVisible(false)}>
          <Dialog.Title>{t('settings.theme')}</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group
              onValueChange={handleThemeChange}
              value={themeMode}>
              <RadioButton.Item
                label={t('settings.theme_mode.light')}
                value="light"
              />
              <RadioButton.Item
                label={t('settings.theme_mode.dark')}
                value="dark"
              />
              <RadioButton.Item
                label={t('settings.theme_mode.auto')}
                value="auto"
              />
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setThemeDialogVisible(false)}>
              {t('common.cancel')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  logoutContainer: {
    padding: 24,
    marginTop: 24,
  },
  logoutButton: {
    paddingVertical: 8,
  },
});
