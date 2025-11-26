import React from 'react';
import { useTranslation } from 'react-i18next';

import {
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
  UIManager,
  View,
} from 'react-native';
import {
  Avatar,
  Button,
  IconButton,
  Menu,
  Surface,
  Text,
  TextInput,
  TouchableRipple,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { getAuthToken, loginBasic, verifyTwoFactor } from '@/api/auth';
import { getCurrentUser } from '@/api/user';
import { useAppTheme } from '@/hooks/useAppTheme';
import { supportedLanguages } from '@/i18n';
import { type SavedAccount, useAuthStore } from '@/store/auth';
import { useLanguageStore } from '@/store/language';
import { spacing } from '@/styles';
import { AuthState } from '@/types/api';
import { logger } from '@/utils/logger';

import TwoFactorDialog from './components/TwoFactorDialog';

const MODULE = 'LoginScreen';

const SavedAccountItem = ({
  account,
  onPress,
  onRemove,
}: {
  account: SavedAccount;
  onPress: () => void;
  onRemove: () => void;
}) => {
  const { theme } = useAppTheme();

  return (
    <Surface
      style={[
        styles.savedAccountItem,
        { backgroundColor: theme.colors.surfaceVariant },
      ]}
      elevation={1}>
      <TouchableRipple
        onPress={onPress}
        style={styles.savedAccountContent}
        borderless>
        <View style={styles.savedAccountRow}>
          <Avatar.Image
            size={40}
            source={{ uri: account.currentAvatarThumbnailImageUrl || account.userIcon }}
          />
          <View style={styles.savedAccountInfo}>
            <Text variant="titleMedium" numberOfLines={1}>
              {account.displayName}
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.text.secondary }}>
              {account.username}
            </Text>
          </View>
        </View>
      </TouchableRipple>
      <IconButton
        icon="close"
        size={20}
        onPress={onRemove}
        style={styles.removeButton}
      />
    </Surface>
  );
};

const LoginScreen = () => {
  const { t } = useTranslation();
  const { theme } = useAppTheme();
  const {
    setAuthToken,
    setUser,
    setIsLoggingIn,
    fetchConfig,
    saveAccount,
    savedAccounts,
    removeAccount,
    loginWithAccount,
  } = useAuthStore();
  const { language, setLanguage } = useLanguageStore();

  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [twoFAVisible, setTwoFAVisible] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [requiresTwoFactorAuth, setRequiresTwoFactorAuth] = React.useState<
    string[]
  >([]);
  const [showLanguageMenu, setShowLanguageMenu] = React.useState(false);
  const [showSavedAccounts, setShowSavedAccounts] = React.useState(true);

  // Enable LayoutAnimation for Android
  React.useEffect(() => {
    if (Platform.OS === 'android') {
      if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
      }
    }
  }, []);

  // 如果有保存的账号，默认显示保存账号列表
  React.useEffect(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (savedAccounts.length > 0) {
      setShowSavedAccounts(true);
    } else {
      setShowSavedAccounts(false);
    }
  }, [savedAccounts.length]);

  const handleLoginSuccess = async (user: any) => {
    try {
      setUser(user);

      // 获取认证 token
      try {
        const authToken = await getAuthToken();
        setAuthToken(authToken || user?.id || 'session');
        logger.info(MODULE, 'Auth token set', {
          token: authToken ? 'found' : 'fallback',
        });
      } catch (tokenError) {
        logger.warn(MODULE, 'Failed to get auth token', tokenError);
        setAuthToken(user?.id || 'session');
      }

      // 保存账号信息
      saveAccount();

      // 获取配置信息
      try {
        await fetchConfig();
      } catch (configError) {
        logger.warn(MODULE, 'Failed to fetch config after login', configError);
      }
    } catch (e: unknown) {
      logger.error(MODULE, 'Failed to process login success', e);
      setError(t('errors.unknown_error'));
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
          await handleLoginSuccess(user);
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
        setError(
          result.message || t('errors.unauthorized'),
        );
        break;

      case AuthState.RATE_LIMITED:
        setError(
          result.message || t('login.too_many_attempts'),
        );
        break;

      case AuthState.NETWORK_ERROR:
        setError(
          result.message || t('errors.network_error'),
        );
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
          setTwoFAVisible(false);
          await handleLoginSuccess(user);
        } catch (e: unknown) {
          logger.error(MODULE, 'Failed to get user information after 2FA', e);
          setError(t('errors.unknown_error'));
        }
        break;

      case AuthState.UNAUTHORIZED:
        setError(result.message || t('login.invalid_verification_code'));
        break;

      case AuthState.FORBIDDEN:
        setError(
          result.message || t('errors.unauthorized'),
        );
        break;

      case AuthState.RATE_LIMITED:
        setError(
          result.message || t('login.too_many_attempts'),
        );
        break;

      case AuthState.NETWORK_ERROR:
        setError(
          result.message || t('errors.network_error'),
        );
        break;

      default:
        setError(t('login.verification_failed'));
    }

    setLoading(false);
    setIsLoggingIn(false);
  };

  const handleSavedAccountLogin = async (account: SavedAccount) => {
    setLoading(true);
    setError(null);
    const success = await loginWithAccount(account);
    if (!success) {
      // 如果登录失败（例如 cookie 过期），自动切换到登录表单并预填用户名
      setUsername(account.username);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setShowSavedAccounts(false);
      setError(t('login.saved_login_failed'));
    }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">

          {/* 顶部工具栏：语言切换 */}
          <View style={styles.topBar}>
            <Menu
              visible={showLanguageMenu}
              onDismiss={() => setShowLanguageMenu(false)}
              anchor={
                <Button
                  mode="text"
                  onPress={() => setShowLanguageMenu(true)}
                  icon="translate">
                  {supportedLanguages.find(l => l.code === language)?.name}
                </Button>
              }>
              {supportedLanguages.map(lang => (
                <Menu.Item
                  key={lang.code}
                  onPress={() => {
                    setLanguage(lang.code);
                    setShowLanguageMenu(false);
                  }}
                  title={lang.name}
                />
              ))}
            </Menu>
          </View>

          <View style={styles.logoContainer}>
            <MaterialCommunityIcons
              name="virtual-reality"
              size={80}
              color={theme.colors.primary}
            />
            <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.primary }]}>
              VRCrn
            </Text>
            <Text variant="bodyLarge" style={{ color: theme.colors.text.secondary }}>
              {t('login.subtitle', 'Your VRChat Client')}
            </Text>
          </View>

          <View style={styles.formContainer}>
            {showSavedAccounts && savedAccounts.length > 0 ? (
              <View style={styles.savedAccountsContainer}>
                <Text variant="titleMedium" style={styles.sectionTitle}>
                  {t('login.saved_accounts', 'Saved Accounts')}
                </Text>
                {savedAccounts.map(account => (
                  <SavedAccountItem
                    key={account.id}
                    account={account}
                    onPress={() => handleSavedAccountLogin(account)}
                    onRemove={() => removeAccount(account.id)}
                  />
                ))}
                <Button
                  mode="text"
                  onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setShowSavedAccounts(false);
                  }}
                  style={styles.switchButton}>
                  {t('login.login_other_account', 'Login with another account')}
                </Button>
              </View>
            ) : (
              <>
                <Text variant="headlineSmall" style={styles.loginTitle}>
                  {t('login.title')}
                </Text>
                <View style={styles.spacer12} />
                <TextInput
                  label={t('login.username')}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  style={styles.input}
                  mode="outlined"
                  left={<TextInput.Icon icon="account" />}
                />
                <View style={styles.spacer12} />
                <TextInput
                  label={t('login.password')}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  style={styles.input}
                  mode="outlined"
                  left={<TextInput.Icon icon="lock" />}
                />
                <View style={styles.spacer24} />
                <Button
                  mode="contained"
                  onPress={doLogin}
                  loading={loading}
                  disabled={!username || !password}
                  style={styles.loginButton}
                  contentStyle={styles.loginButtonContent}>
                  {t('login.login_button')}
                </Button>

                {savedAccounts.length > 0 && (
                  <Button
                    mode="text"
                    onPress={() => {
                      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                      setShowSavedAccounts(true);
                    }}
                    style={styles.switchButton}>
                    {t('login.back_to_saved', 'Back to saved accounts')}
                  </Button>
                )}
              </>
            )}

            {error ? (
              <Surface style={[styles.errorContainer, { backgroundColor: theme.colors.errorContainer }]}>
                <MaterialCommunityIcons name="alert-circle" size={20} color={theme.colors.error} />
                <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
              </Surface>
            ) : null}
          </View>

          <TwoFactorDialog
            visible={twoFAVisible}
            onDismiss={() => setTwoFAVisible(false)}
            onVerify={handleVerify}
            availableMethods={requiresTwoFactorAuth}
          />
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: 20,
    zIndex: 10,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
    marginTop: spacing.xxl,
  },
  title: {
    fontWeight: 'bold',
    marginTop: spacing.sm,
  },
  formContainer: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  loginTitle: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  input: {
    backgroundColor: 'transparent',
  },
  loginButton: {
    marginTop: spacing.sm,
  },
  loginButtonContent: {
    height: 48,
  },
  switchButton: {
    marginTop: spacing.md,
  },
  savedAccountsContainer: {
    width: '100%',
  },
  sectionTitle: {
    marginBottom: spacing.md,
    marginLeft: spacing.xs,
  },
  savedAccountItem: {
    borderRadius: 12,
    marginBottom: spacing.sm,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
  },
  savedAccountContent: {
    flex: 1,
    padding: spacing.md,
  },
  savedAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  savedAccountInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  removeButton: {
    marginRight: spacing.xs,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 8,
    marginTop: spacing.lg,
  },
  errorText: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  spacer12: {
    height: spacing.md,
  },
  spacer24: {
    height: spacing.xl,
  },
});

export default LoginScreen;
