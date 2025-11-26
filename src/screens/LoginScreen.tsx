import React from 'react';
import {useTranslation} from 'react-i18next';

import {StyleSheet, View} from 'react-native';
import {Button, Text, TextInput} from 'react-native-paper';

import {getAuthToken,loginBasic, verifyTwoFactor} from '@/api/auth';
import {getCurrentUser} from '@/api/user';
import {useAppTheme} from '@/hooks/useAppTheme';
import {useAuthStore} from '@/store/auth';
import {spacing} from '@/styles';
import {AuthState} from '@/types/api';
import {logger} from '@/utils/logger';

import TwoFactorDialog from './components/TwoFactorDialog';

const MODULE = 'LoginScreen';

const LoginScreen = () => {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {setAuthToken, setUser, setIsLoggingIn, fetchConfig} = useAuthStore();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [twoFAVisible, setTwoFAVisible] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [requiresTwoFactorAuth, setRequiresTwoFactorAuth] = React.useState<
    string[]
  >([]);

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
          
          // 获取认证 token (cookie 名称，用于标识登录状态)
          try {
            const authToken = await getAuthToken();
            setAuthToken(authToken || user?.id || 'session');
            logger.info(MODULE, 'Auth token set', {token: authToken ? 'found' : 'fallback'});
          } catch (tokenError) {
            logger.warn(MODULE, 'Failed to get auth token', tokenError);
            setAuthToken(user?.id || 'session');
          }

          // 登录成功后获取配置信息
          try {
            await fetchConfig();
          } catch (configError) {
            // 配置获取失败不影响登录流程，错误已在 fetchConfig 中处理
            logger.warn(MODULE, 'Failed to fetch config after login', configError);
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
          setUser(user);
          setTwoFAVisible(false);
          
          // 获取认证 token (cookie 名称，用于标识登录状态)
          try {
            const authToken = await getAuthToken();
            setAuthToken(authToken || user?.id || 'session');
            logger.info(MODULE, 'Auth token set after 2FA', {token: authToken ? 'found' : 'fallback'});
          } catch (tokenError) {
            logger.warn(MODULE, 'Failed to get auth token after 2FA', tokenError);
            setAuthToken(user?.id || 'session');
          }

          // 2FA 验证成功后获取配置信息
          try {
            await fetchConfig();
          } catch (configError) {
            // 配置获取失败不影响登录流程，错误已在 fetchConfig 中处理
            logger.warn(MODULE, 'Failed to fetch config after 2FA', configError);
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

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <Text variant="headlineSmall" style={{color: theme.colors.text.primary}}>{t('login.title')}</Text>
      <View style={styles.spacer12} />
      <TextInput
        label={t('login.username')}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        style={styles.input}
      />
      <View style={styles.spacer8} />
      <TextInput
        label={t('login.password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />
      <View style={styles.spacer12} />
      <Button
        mode="contained"
        onPress={doLogin}
        loading={loading}
        disabled={!username || !password}>
        {t('login.login_button')}
      </Button>
      {error ? (
        <>
          <View style={styles.spacer12} />
          <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
        </>
      ) : null}
      <TwoFactorDialog
        visible={twoFAVisible}
        onDismiss={() => setTwoFAVisible(false)}
        onVerify={handleVerify}
        availableMethods={requiresTwoFactorAuth}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
  },
  input: {
    width: '100%',
  },
  spacer8: {
    height: spacing.sm,
  },
  spacer12: {
    height: spacing.md,
  },
  errorText: {
    // 使用theme.colors.error动态设置
  },
});

export default LoginScreen;
