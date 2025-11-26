import React, {useEffect} from 'react';
import {useTranslation} from 'react-i18next';

import {ScrollView, StyleSheet, TouchableOpacity, View} from 'react-native';
import {
  Button,
  Dialog,
  Divider,
  IconButton,
  List,
  Portal,
  Text,
  TextInput,
} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import {getAuthToken, loginBasic, verifyTwoFactor} from '@/api/auth';
import {getCurrentUser} from '@/api/user';
import {useAppTheme} from '@/hooks/useAppTheme';
import {
  type StoredAccount,
  useAccountManagerStore,
} from '@/store/accountManager';
import {useAuthStore} from '@/store/auth';
import {
  type SupportedLanguage,
  supportedLanguages,
  useLanguageStore,
} from '@/store/language';
import {spacing} from '@/styles';
import {AuthState} from '@/types/api';
import {logger} from '@/utils/logger';

import TwoFactorDialog from './components/TwoFactorDialog';

const MODULE = 'LoginScreen';

const LoginScreen = () => {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {setAuthToken, setUser, setIsLoggingIn, fetchConfig, authToken} =
    useAuthStore();
  const {accounts, addAccount, switchAccount, removeAccount} =
    useAccountManagerStore();
  const {language, setLanguage} = useLanguageStore();

  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [twoFAVisible, setTwoFAVisible] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [requiresTwoFactorAuth, setRequiresTwoFactorAuth] = React.useState<
    string[]
  >([]);

  // 对话框状态
  const [languageDialogVisible, setLanguageDialogVisible] =
    React.useState(false);
  const [accountsDialogVisible, setAccountsDialogVisible] =
    React.useState(false);
  const [deleteAccountDialogVisible, setDeleteAccountDialogVisible] =
    React.useState(false);
  const [accountToDelete, setAccountToDelete] = React.useState<string | null>(
    null,
  );

  // 检查是否有已保存的账号
  useEffect(() => {
    if (accounts.length > 0 && !authToken) {
      logger.debug(
        MODULE,
        'Found saved accounts, showing quick login options',
        {
          accountCount: accounts.length,
        },
      );
    }
  }, [accounts, authToken]);

  // 从已保存的账号快速登录
  const quickLogin = async (account: StoredAccount) => {
    setLoading(true);
    setError(null);

    try {
      logger.info(MODULE, 'Quick login attempt', {
        username: account.username,
        displayName: account.displayName,
      });

      // 更新 auth store
      setAuthToken(account.authToken, false);
      setUser(account.user);

      // 切换活跃账号
      switchAccount(account.id);

      // 验证登录状态
      try {
        const user = await getCurrentUser();
        if (user) {
          setUser(user);

          // 获取新的 WebSocket token
          try {
            const wsToken = await getAuthToken();
            if (wsToken) {
              logger.info(
                MODULE,
                'Quick login successful, WebSocket token obtained',
              );
            }
          } catch (tokenError) {
            logger.warn(
              MODULE,
              'Failed to get WebSocket token during quick login',
              tokenError,
            );
          }

          // 获取配置信息
          try {
            await fetchConfig();
          } catch (configError) {
            logger.warn(
              MODULE,
              'Failed to fetch config during quick login',
              configError,
            );
          }

          logger.info(MODULE, 'Quick login successful');
        } else {
          throw new Error('Failed to verify account');
        }
      } catch (verificationError) {
        logger.error(
          MODULE,
          'Quick login verification failed',
          verificationError,
        );
        setError(t('login.session_expired'));
      }
    } catch (loginError) {
      logger.error(MODULE, 'Quick login failed', loginError);
      setError(t('login.login_failed'));
    } finally {
      setLoading(false);
    }
  };

  const doLogin = async () => {
    setLoading(true);
    setIsLoggingIn(true);
    setError(null);

    const result = await loginBasic(username, password);

    switch (result.state) {
      case AuthState.AUTHENTICATED:
        try {
          const user = await getCurrentUser();
          setUser(user);

          // 获取认证 token
          let authTokenValue: string;
          try {
            const token = await getAuthToken();
            authTokenValue = token || user?.id || 'session';
          } catch (tokenError) {
            logger.warn(MODULE, 'Failed to get auth token', tokenError);
            authTokenValue = user?.id || 'session';
          }

          setAuthToken(authTokenValue);

          // 保存账号到账号管理器
          addAccount({
            username,
            displayName: user?.displayName || username,
            avatarUrl: user?.currentAvatarImageUrl,
            authToken: authTokenValue,
            user,
            loginMethod: 'basic',
          });

          logger.info(MODULE, 'Login successful, account saved', {
            username,
            displayName: user?.displayName,
          });

          // 登录成功后获取配置信息
          try {
            await fetchConfig();
          } catch (configError) {
            logger.warn(
              MODULE,
              'Failed to fetch config after login',
              configError,
            );
          }
        } catch (e: unknown) {
          logger.error(MODULE, 'Failed to get user information', e);
          setError(t('errors.unknown_error'));
        }
        break;

      case AuthState.NEED_2FA:
        setRequiresTwoFactorAuth(result.requiresTwoFactorAuth || []);
        setTwoFAVisible(true);
        break;

      case AuthState.UNAUTHORIZED:
        setError(result.message || t('login.invalid_credentials'));
        break;

      case AuthState.FORBIDDEN:
        setError(result.message || t('errors.unauthorized'));
        break;

      case AuthState.RATE_LIMITED:
        setError(result.message || t('login.too_many_attempts'));
        break;

      case AuthState.NETWORK_ERROR:
        setError(result.message || t('errors.network_error'));
        break;

      default:
        setError(t('errors.unknown_error'));
    }

    setLoading(false);
    setIsLoggingIn(false);
  };

  const handleVerify = async (
    method: 'otp' | 'totp' | 'emailotp',
    code: string,
  ) => {
    setLoading(true);
    setIsLoggingIn(true);
    setError(null);

    const result = await verifyTwoFactor(method, code);

    switch (result.state) {
      case AuthState.AUTHENTICATED:
        try {
          const user = await getCurrentUser();
          setUser(user);
          setTwoFAVisible(false);

          // 获取认证 token
          let authTokenValue: string;
          try {
            const token = await getAuthToken();
            authTokenValue = token || user?.id || 'session';
          } catch (tokenError) {
            logger.warn(
              MODULE,
              'Failed to get auth token after 2FA',
              tokenError,
            );
            authTokenValue = user?.id || 'session';
          }

          setAuthToken(authTokenValue);

          // 保存账号到账号管理器
          addAccount({
            username,
            displayName: user?.displayName || username,
            avatarUrl: user?.currentAvatarImageUrl,
            authToken: authTokenValue,
            user,
            loginMethod: method,
          });

          logger.info(MODULE, '2FA verification successful, account saved', {
            username,
            displayName: user?.displayName,
          });

          // 2FA 验证成功后获取配置信息
          try {
            await fetchConfig();
          } catch (configError) {
            logger.warn(
              MODULE,
              'Failed to fetch config after 2FA',
              configError,
            );
          }
        } catch (e: unknown) {
          logger.error(MODULE, 'Failed to get user information after 2FA', e);
          setError(t('errors.unknown_error'));
        }
        break;

      case AuthState.UNAUTHORIZED:
        setError(result.message || t('login.invalid_verification_code'));
        break;

      case AuthState.FORBIDDEN:
        setError(result.message || t('errors.unauthorized'));
        break;

      case AuthState.RATE_LIMITED:
        setError(result.message || t('login.too_many_attempts'));
        break;

      case AuthState.NETWORK_ERROR:
        setError(result.message || t('errors.network_error'));
        break;

      default:
        setError(t('login.verification_failed'));
    }

    setLoading(false);
    setIsLoggingIn(false);
  };

  // 处理语言选择
  const handleLanguageChange = (lang: SupportedLanguage) => {
    setLanguage(lang);
    setLanguageDialogVisible(false);
  };

  // 处理账号删除
  const handleDeleteAccount = (accountId: string) => {
    setAccountToDelete(accountId);
    setDeleteAccountDialogVisible(true);
  };

  const confirmDeleteAccount = () => {
    if (accountToDelete) {
      removeAccount(accountToDelete);
      setAccountToDelete(null);
    }
    setDeleteAccountDialogVisible(false);
  };

  // 获取语言显示名称
  const getLanguageDisplayName = (langCode: string) => {
    const lang = supportedLanguages.find(l => l.code === langCode);
    return lang ? lang.name : langCode;
  };

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {/* 顶部操作按钮 */}
      <View style={styles.header}>
        <IconButton
          icon="account-circle-outline"
          size={24}
          iconColor={theme.colors.text.primary}
          onPress={() => setAccountsDialogVisible(true)}
          disabled={accounts.length === 0}
        />
        <View style={styles.headerSpacer} />
        <IconButton
          icon="translate"
          size={24}
          iconColor={theme.colors.text.primary}
          onPress={() => setLanguageDialogVisible(true)}
        />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* 标题 */}
        <Text
          variant="headlineSmall"
          style={[styles.title, {color: theme.colors.text.primary}]}>
          {t('login.title')}
        </Text>

        <View style={styles.spacer16} />

        {/* 快速登录账号列表 */}
        {accounts.length > 0 && (
          <View style={styles.quickLoginSection}>
            <Text
              variant="titleMedium"
              style={[styles.subtitle, {color: theme.colors.text.secondary}]}>
              {t('login.quick_login')}
            </Text>
            <View style={styles.spacer8} />

            {accounts.map(account => (
              <TouchableOpacity
                key={account.id}
                style={[
                  styles.quickLoginItem,
                  {backgroundColor: theme.colors.surface},
                ]}
                onPress={() => quickLogin(account)}
                disabled={loading}>
                <View style={styles.quickLoginItemContent}>
                  <MaterialCommunityIcons
                    name="account-circle"
                    size={32}
                    color={theme.colors.text.primary}
                  />
                  <View style={styles.quickLoginItemText}>
                    <Text
                      style={[
                        styles.quickLoginUsername,
                        {color: theme.colors.text.primary},
                      ]}>
                      {account.displayName}
                    </Text>
                    <Text
                      style={[
                        styles.quickLoginSubtitle,
                        {color: theme.colors.text.secondary},
                      ]}>
                      {account.username}
                    </Text>
                  </View>
                  {account.isActive && (
                    <View
                      style={[
                        styles.activeIndicator,
                        {backgroundColor: theme.colors.primary},
                      ]}>
                      <MaterialCommunityIcons
                        name="check"
                        size={16}
                        color={theme.colors.onPrimary}
                      />
                    </View>
                  )}
                </View>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={e => {
                    e.stopPropagation();
                    handleDeleteAccount(account.id);
                  }}
                  disabled={loading}>
                  <MaterialCommunityIcons
                    name="close"
                    size={20}
                    color={theme.colors.text.secondary}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}

            <View style={styles.spacer16} />
            <Divider
              style={[styles.divider, {backgroundColor: theme.colors.border}]}
            />
          </View>
        )}

        <View style={styles.spacer16} />

        {/* 登录表单 */}
        <View style={styles.loginForm}>
          <TextInput
            label={t('login.username')}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            style={[styles.input, {backgroundColor: theme.colors.surface}]}
            mode="outlined"
            disabled={loading}
          />
          <View style={styles.spacer8} />
          <TextInput
            label={t('login.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={[styles.input, {backgroundColor: theme.colors.surface}]}
            mode="outlined"
            disabled={loading}
          />

          {error && (
            <>
              <View style={styles.spacer12} />
              <Text style={[styles.errorText, {color: theme.colors.error}]}>
                {error}
              </Text>
            </>
          )}

          <View style={styles.spacer16} />

          <Button
            mode="contained"
            onPress={doLogin}
            loading={loading}
            disabled={!username || !password || loading}
            style={styles.loginButton}
            buttonColor={theme.colors.primary}
            textColor={theme.colors.onPrimary}>
            {t('login.login_button')}
          </Button>
        </View>
      </ScrollView>

      {/* 对话框 */}
      <Portal>
        {/* 语言选择对话框 */}
        <Dialog
          visible={languageDialogVisible}
          onDismiss={() => setLanguageDialogVisible(false)}
          style={{backgroundColor: theme.colors.surface}}>
          <Dialog.Title style={{color: theme.colors.text.primary}}>
            {t('settings.language')}
          </Dialog.Title>
          <Dialog.Content>
            {supportedLanguages.map(lang => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.languageItem,
                  language === lang.code && {
                    backgroundColor: theme.colors.primaryContainer,
                  },
                ]}
                onPress={() => handleLanguageChange(lang.code)}>
                <View style={styles.languageItemContent}>
                  <Text
                    style={[
                      styles.languageName,
                      {color: theme.colors.text.primary},
                    ]}>
                    {getLanguageDisplayName(lang.code)}
                  </Text>
                  {language === lang.code && (
                    <MaterialCommunityIcons
                      name="check"
                      size={20}
                      color={theme.colors.primary}
                    />
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => setLanguageDialogVisible(false)}
              textColor={theme.colors.primary}>
              {t('common.cancel')}
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* 账号管理对话框 */}
        <Dialog
          visible={accountsDialogVisible}
          onDismiss={() => setAccountsDialogVisible(false)}
          style={{backgroundColor: theme.colors.surface}}
          dismissable={true}>
          <Dialog.Title style={{color: theme.colors.text.primary}}>
            {t('login.manage_accounts')}
          </Dialog.Title>
          <Dialog.Content>
            {accounts.map(account => (
              <List.Item
                key={account.id}
                title={account.displayName}
                description={account.username}
                left={() => (
                  <List.Icon
                    icon="account-circle"
                    color={theme.colors.text.primary}
                  />
                )}
                right={() => (
                  <View style={styles.accountActions}>
                    {account.isActive ? (
                      <Text
                        style={[
                          styles.activeBadge,
                          {backgroundColor: theme.colors.primary},
                        ]}>
                        {t('login.active')}
                      </Text>
                    ) : (
                      <Button
                        mode="text"
                        onPress={() => quickLogin(account)}
                        textColor={theme.colors.primary}
                        compact>
                        {t('login.login')}
                      </Button>
                    )}
                    <IconButton
                      icon="close"
                      size={20}
                      iconColor={theme.colors.text.secondary}
                      onPress={() => handleDeleteAccount(account.id)}
                    />
                  </View>
                )}
                onPress={() => !account.isActive && quickLogin(account)}
              />
            ))}
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => setAccountsDialogVisible(false)}
              textColor={theme.colors.primary}>
              {t('common.close')}
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* 删除账号确认对话框 */}
        <Dialog
          visible={deleteAccountDialogVisible}
          onDismiss={() => setDeleteAccountDialogVisible(false)}
          style={{backgroundColor: theme.colors.surface}}>
          <Dialog.Icon icon="alert" color={theme.colors.error} />
          <Dialog.Title style={{color: theme.colors.text.primary}}>
            {t('login.delete_account_title')}
          </Dialog.Title>
          <Dialog.Content>
            <Text
              style={[styles.dialogText, {color: theme.colors.text.primary}]}>
              {t('login.delete_account_confirm')}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => setDeleteAccountDialogVisible(false)}
              textColor={theme.colors.text.primary}>
              {t('common.cancel')}
            </Button>
            <Button
              onPress={confirmDeleteAccount}
              textColor={theme.colors.error}>
              {t('common.confirm')}
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* 2FA验证对话框 */}
        <TwoFactorDialog
          visible={twoFAVisible}
          onDismiss={() => setTwoFAVisible(false)}
          onVerify={handleVerify}
          availableMethods={requiresTwoFactorAuth}
        />
      </Portal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  headerSpacer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.base,
  },
  title: {
    textAlign: 'center',
    fontWeight: 'bold',
  },
  subtitle: {
    textAlign: 'center',
    fontWeight: '500',
  },
  quickLoginSection: {
    marginBottom: spacing.lg,
  },
  quickLoginItem: {
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  quickLoginItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  quickLoginItemText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  quickLoginUsername: {
    fontSize: 16,
    fontWeight: '600',
  },
  quickLoginSubtitle: {
    fontSize: 14,
  },
  activeIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    padding: spacing.xs,
  },
  loginForm: {
    width: '100%',
  },
  input: {
    width: '100%',
  },
  loginButton: {
    width: '100%',
    paddingVertical: spacing.xs,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  languageItem: {
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  languageItemContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  languageName: {
    fontSize: 16,
    fontWeight: '500',
  },
  accountActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    fontSize: 12,
    color: 'white',
    fontWeight: '500',
  },
  dialogText: {
    fontSize: 14,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    marginVertical: spacing.md,
  },
  spacer8: {
    height: spacing.sm,
  },
  spacer12: {
    height: spacing.md,
  },
  spacer16: {
    height: spacing.lg,
  },
});

export default LoginScreen;
