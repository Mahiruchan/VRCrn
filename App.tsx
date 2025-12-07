import React, {useEffect} from 'react';
import {
  PaperProvider,
  MD3LightTheme,
  MD3DarkTheme,
  configureFonts,
} from 'react-native-paper';
import {AppState, Platform, Appearance} from 'react-native';
import notifee, {EventType} from '@notifee/react-native';

import '@/i18n';
import AppNavigator from '@/navigation';
import Toast from '@/components/Toast';
import {useToastStore} from '@/store/toast';
import {useAuthStore} from '@/store/auth';
import {useThemeStore} from '@/store/theme';
import {configService} from '@/services/configService';
import {notificationService} from '@/services/notificationService';
import {backgroundService} from '@/services/backgroundService';
import {permissionService} from '@/services/permissionService';
import {lightTheme, darkTheme} from '@/styles/theme';

// 创建Paper主题配置
const createPaperTheme = (isDark: boolean) => {
  const baseTheme = isDark ? MD3DarkTheme : MD3LightTheme;
  const appTheme = isDark ? darkTheme : lightTheme;

  return {
    ...baseTheme,
    fonts: configureFonts({config: baseTheme.fonts}),
    colors: {
      ...baseTheme.colors,
      primary: appTheme.colors.primary,
      onPrimary: appTheme.colors.onPrimary,
      primaryContainer: appTheme.colors.primaryContainer,
      onPrimaryContainer: appTheme.colors.onPrimaryContainer,
      secondary: appTheme.colors.secondary,
      onSecondary: appTheme.colors.onSecondary,
      secondaryContainer: appTheme.colors.secondaryContainer,
      onSecondaryContainer: appTheme.colors.onSecondaryContainer,
      tertiary: appTheme.colors.tertiary,
      onTertiary: appTheme.colors.onTertiary,
      tertiaryContainer: appTheme.colors.tertiaryContainer,
      onTertiaryContainer: appTheme.colors.onTertiaryContainer,
      error: appTheme.colors.error,
      onError: appTheme.colors.onError,
      errorContainer: appTheme.colors.errorContainer,
      onErrorContainer: appTheme.colors.onErrorContainer,
      background: appTheme.colors.background,
      onBackground: appTheme.colors.onBackground,
      surface: appTheme.colors.surface,
      onSurface: appTheme.colors.onSurface,
      surfaceVariant: appTheme.colors.surfaceVariant,
      onSurfaceVariant: appTheme.colors.onSurfaceVariant,
      outline: appTheme.colors.outline,
      outlineVariant: appTheme.colors.outlineVariant,
      backdrop: appTheme.colors.backdrop,
    },
  };
};

const AppContent = () => {
  const {message, hideToast} = useToastStore();
  const {authToken, checkAuthStatus} = useAuthStore();
  const {setSystemDark} = useThemeStore();

  // 监听系统主题变化
  useEffect(() => {
    const colorScheme = Appearance.getColorScheme();
    setSystemDark(colorScheme === 'dark');

    const subscription = Appearance.addChangeListener(({colorScheme}) => {
      setSystemDark(colorScheme === 'dark');
    });

    return () => subscription.remove();
  }, [setSystemDark]);

  useEffect(() => {
    // 初始化权限服务（必须在其他服务之前）
    const initializePermissions = async () => {
      try {
        console.log('[App] Initializing permissions...');
        const permissionStatus = await permissionService.initialize();
        console.log('[App] Permission status:', permissionStatus);

        if (!permissionService.areAllPermissionsGranted()) {
          console.warn('[App] Some permissions are missing:', permissionStatus);
        }
      } catch (error) {
        console.error('[App] Failed to initialize permissions:', error);
      }
    };

    // 初始化通知服务
    const initializeNotifications = async () => {
      try {
        await notificationService.initialize();
        console.log('[App] Notification service initialized');
      } catch (error) {
        console.error('[App] Failed to initialize notifications:', error);
      }
    };

    // 按顺序初始化服务
    const initializeServices = async () => {
      await initializePermissions();
      await initializeNotifications();
    };

    initializeServices();

    // 🔔 监听应用状态变化（前台/后台）
    const appStateSubscription = AppState.addEventListener(
      'change',
      async nextAppState => {
        console.log('[App] AppState changed to:', nextAppState);

        if (nextAppState === 'active') {
          console.log('[App] 🟢 App became ACTIVE (foreground)');

          // 应用回到前台时，检查前台服务状态
          if (authToken && Platform.OS === 'android') {
            const serviceInfo = backgroundService.getServiceInfo();
            console.log(
              '[App] Background service info on foreground:',
              serviceInfo,
            );

            // 如果前台服务正在运行，更新通知状态
            if (serviceInfo.isRunning) {
              console.log(
                '[App] Updating background service notification for foreground',
              );
              await backgroundService.updateNotification(
                'VRCX WebSocket连接',
                '应用已回到前台，连接正常运行',
              );
            } else {
              console.log(
                '[App] Background service not running when app became active',
              );
            }
          }
        } else if (nextAppState === 'background') {
          console.log('[App] 🔴 App went to BACKGROUND');

          // 应用进入后台时，启动前台服务（仅Android）
          if (authToken && Platform.OS === 'android') {
            try {
              const serviceInfo = backgroundService.getServiceInfo();
              console.log(
                '[App] Current service info before background start:',
                serviceInfo,
              );

              if (!backgroundService.isServiceRunning()) {
                console.log(
                  '[App] Starting background service for WebSocket connection',
                );
                await backgroundService.start({
                  taskTitle: 'VRCX WebSocket连接',
                  taskDesc: '保持与VRChat服务器的连接以接收实时更新',
                });
                console.log('[App] Background service started successfully');
              } else {
                console.log(
                  '[App] Background service already running, updating notification',
                );
                await backgroundService.updateNotification(
                  'VRCX WebSocket连接',
                  '应用在后台运行，保持连接活跃',
                );
              }
            } catch (error) {
              console.error('[App] Failed to start background service:', error);

              // 发送错误通知给用户
              await notificationService.showNotification(
                'VRCX后台服务启动失败',
                '无法启动后台服务，请检查应用权限设置',
              );
            }
          }
        } else if (nextAppState === 'inactive') {
          console.log('[App] 🟡 App became INACTIVE (transitioning)');
        }
      },
    );

    // 🔔 设置前台通知事件监听器
    const unsubscribeForeground = notifee.onForegroundEvent((event: any) => {
      const {type, detail} = event;
      console.log('[App] Foreground event:', type, detail);

      if (type === EventType.DELIVERED) {
        console.log('[App] ✅ Notification delivered in foreground');
      }

      if (type === EventType.PRESS) {
        console.log('[App] Notification pressed:', detail.notification);

        // 如果点击的是前台服务通知，可以执行特定操作
        if (detail.notification?.data?.type === 'background_service') {
          console.log('[App] Background service notification pressed');
        }
      }
    });

    // 应用启动时检查认证状态
    const initializeAuth = async () => {
      if (authToken) {
        const isValid = await checkAuthStatus();
        if (isValid) {
          // 认证状态有效，启动配置服务
          configService.start();

          // 如果应用启动时就在后台（不太可能，但为了完整性），启动前台服务
          if (
            AppState.currentState === 'background' &&
            Platform.OS === 'android'
          ) {
            try {
              await backgroundService.start({
                taskTitle: 'VRCX WebSocket连接',
                taskDesc: '保持与VRChat服务器的连接以接收实时更新',
              });
            } catch (error) {
              console.error(
                '[App] Failed to start background service on init:',
                error,
              );
            }
          }
        }
      }
    };

    initializeAuth();

    // 清理函数
    return () => {
      appStateSubscription.remove(); // 移除 AppState 监听
      unsubscribeForeground(); // 取消通知事件监听
      configService.stop();

      // 停止前台服务
      if (Platform.OS === 'android') {
        backgroundService.stop().catch(error => {
          console.error('[App] Failed to stop background service:', error);
        });
      }
    };
  }, [authToken, checkAuthStatus]);

  // 监听认证状态变化
  useEffect(() => {
    if (authToken) {
      // 用户登录时启动配置服务
      configService.start();
    } else {
      // 用户登出时停止配置服务和前台服务
      configService.stop();

      if (Platform.OS === 'android') {
        backgroundService.stop().catch(error => {
          console.error(
            '[App] Failed to stop background service on logout:',
            error,
          );
        });
      }
    }
  }, [authToken]);

  return (
    <>
      {/* 全局 Toast 通过 Portal 顶层显示，不遮挡底部操作 */}
      <Toast message={message} onDismiss={hideToast} />
      <AppNavigator />
    </>
  );
};

export default function App() {
  const {theme} = useThemeStore();
  const paperTheme = createPaperTheme(theme.dark);

  return (
    <PaperProvider theme={paperTheme}>
      <AppContent />
    </PaperProvider>
  );
}
