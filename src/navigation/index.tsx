import React, {useEffect, useMemo} from 'react';
import {useTranslation} from 'react-i18next';

import {useColorScheme} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import type {BottomTabNavigationOptions} from '@react-navigation/bottom-tabs';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import type {RouteProp} from '@react-navigation/native';
import {DarkTheme, DefaultTheme, NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';

import {useAppTheme} from '@/hooks/useAppTheme';
import FeedScreen from '@/screens/FeedScreen';
import FriendsScreen from '@/screens/FriendsScreen';
import HomeScreen from '@/screens/HomeScreen';
import LoginScreen from '@/screens/LoginScreen';
import MyProfileScreen from '@/screens/MyProfileScreen';
import NotificationsScreen from '@/screens/NotificationsScreen';
import OSCChatScreen from '@/screens/OSCChatScreen';
import OSCControlScreen from '@/screens/OSCControlScreen';
import SettingsScreen from '@/screens/SettingsScreen';
import UserProfileScreen from '@/screens/UserProfileScreen';
import WorldDetailScreen from '@/screens/WorldDetailScreen';
import WorldsScreen from '@/screens/WorldsScreen';
import {useAuthStore} from '@/store/auth';
import {useThemeStore} from '@/store/theme';
import type {MainTabParamList, RootStackParamList} from '@/types/navigation';
import {logger} from '@/utils/logger';

const MODULE = 'Navigation';

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// 提取稳定的顶层 Tab 图标组件，避免在渲染期间定义嵌套组件
const TabIconFriends = ({focused, color, size}: {focused: boolean; color: string; size: number}) => {
  const iconName = focused ? 'account-multiple' : 'account-multiple-outline';
  return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
};

const TabIconHome = ({color, size}: {focused: boolean; color: string; size: number}) => {
  return <MaterialCommunityIcons name={'home'} size={size} color={color} />;
};

const TabIconWorlds = ({color, size}: {focused: boolean; color: string; size: number}) => {
  return <MaterialCommunityIcons name={'earth'} size={size} color={color} />;
};

const TabIconFeed = ({color, size}: {focused: boolean; color: string; size: number}) => {
  return <MaterialCommunityIcons name={'timeline'} size={size} color={color} />;
};

const TabIconDefault = ({color, size}: {focused: boolean; color: string; size: number}) => {
  return <MaterialCommunityIcons name={'help-circle-outline'} size={size} color={color} />;
};

function MainTabs() {
  const {t} = useTranslation();
  const {theme} = useAppTheme();

  const screenOptions = ({route}: {route: RouteProp<MainTabParamList, keyof MainTabParamList>}): BottomTabNavigationOptions => ({
    tabBarIcon: ({focused, color, size}: {focused: boolean; color: string; size: number}) => {
      const iconsMap: Record<string, ({focused, color, size}: {focused: boolean; color: string; size: number}) => React.ReactNode> = {
        Friends: TabIconFriends,
        Home: TabIconHome,
        Worlds: TabIconWorlds,
        Feed: TabIconFeed,
      };
      const IconRenderer = iconsMap[route.name] || TabIconDefault;
      return <IconRenderer focused={focused} color={color} size={size} />;
    },
    tabBarActiveTintColor: theme.colors.primary,
    tabBarInactiveTintColor: theme.colors.text.tertiary,
    tabBarStyle: {
      backgroundColor: theme.colors.surface,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      paddingBottom: 5,
      paddingTop: 5,
      height: 60,
    },
    tabBarLabelStyle: {
      fontSize: 12,
      fontWeight: '500',
    },
  });

  return (
    <Tab.Navigator
      screenOptions={screenOptions}
    >
      <Tab.Screen
        name="Feed"
        component={FeedScreen}
        options={{
          title: t('tabs.feed'),
          headerShown: true,
          headerStyle: {
            backgroundColor: theme.colors.primary,
          },
          headerTintColor: theme.colors.surface,
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      />
      <Tab.Screen
        name="Friends"
        component={FriendsScreen}
        options={{
          title: t('tabs.friends'),
          headerShown: true,
          headerStyle: {
            backgroundColor: theme.colors.primary,
          },
          headerTintColor: theme.colors.surface,
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      />
      <Tab.Screen
        name="Worlds"
        component={WorldsScreen}
        options={{
          title: t('tabs.worlds'),
          headerShown: true,
          headerStyle: {
            backgroundColor: theme.colors.primary,
          },
          headerTintColor: theme.colors.surface,
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      />
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: t('tabs.home'),
          headerShown: true,
          headerStyle: {
            backgroundColor: theme.colors.primary,
          },
          headerTintColor: theme.colors.surface,
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      />
    </Tab.Navigator>
  );
}

const AppNavigator = () => {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {authToken, checkAuthStatus} = useAuthStore();
  const [isInitializing, setIsInitializing] = React.useState(true);
  const {mode: themeMode} = useThemeStore();
  const systemColorScheme = useColorScheme();

  // 应用启动时检查认证状态（只执行一次）
  useEffect(() => {
    const initAuth = async () => {
      logger.debug(MODULE, 'App initializing, checking auth', {hasToken: !!authToken});

      if (authToken) {
        try {
          const result = await checkAuthStatus();
          logger.info(MODULE, 'Initial auth check result', {isAuthenticated: result});
          if (!result) {
            // Token 无效，清空
            logger.warn(MODULE, 'Auth token invalid on startup');
          }
        } catch (error) {
          logger.error(MODULE, 'Failed to check auth status', error);
        }
      } else {
        logger.debug(MODULE, 'No auth token on startup');
      }
      setIsInitializing(false);
    };

    initAuth();
  }, []); // 只在挂载时执行一次

  // 根据主题模式确定使用的导航主题
  const navigationTheme = useMemo(() => {
    const isDark = themeMode === 'dark' || (themeMode === 'auto' && systemColorScheme === 'dark');

    if (isDark) {
      return {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          primary: theme.colors.primary,
          background: theme.colors.background,
          card: theme.colors.surface,
          text: theme.colors.text.primary,
          border: theme.colors.border,
        },
      };
    }

    return {
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        primary: theme.colors.primary,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.text.primary,
        border: theme.colors.border,
      },
    };
  }, [themeMode, systemColorScheme, theme.colors]);

  // 初始化时显示加载状态
  if (isInitializing) {
    return null;
  }

  // 直接根据 authToken 判断是否登录（响应式）
  const isAuthenticated = !!authToken;

  logger.debug(MODULE, 'Rendering navigation', {
    isAuthenticated,
    tokenPreview: authToken ? authToken.substring(0, 20) + '...' : 'none',
  });

  const stackHeaderStyle = {
    backgroundColor: theme.colors.primary,
  };
  const stackHeaderTintColor = theme.colors.surface;

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{headerShown: false}}>
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="MyProfile"
              component={MyProfileScreen}
              options={{
                headerShown: true,
                title: t('navigation.my_profile'),
                headerBackTitle: t('navigation.back'),
                headerStyle: stackHeaderStyle,
                headerTintColor: stackHeaderTintColor,
              }}
            />
            <Stack.Screen
              name="UserProfile"
              component={UserProfileScreen}
              options={{
                headerShown: true,
                title: t('navigation.user_profile'),
                headerBackTitle: t('navigation.back'),
                headerStyle: stackHeaderStyle,
                headerTintColor: stackHeaderTintColor,
              }}
            />
            <Stack.Screen
              name="WorldDetail"
              component={WorldDetailScreen}
              options={{
                headerShown: true,
                title: t('navigation.world_detail'),
                headerBackTitle: t('navigation.back'),
                headerStyle: stackHeaderStyle,
                headerTintColor: stackHeaderTintColor,
              }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{
                headerShown: true,
                title: t('navigation.settings'),
                headerBackTitle: t('navigation.back'),
                headerStyle: stackHeaderStyle,
                headerTintColor: stackHeaderTintColor,
              }}
            />
            <Stack.Screen
              name="OSCChat"
              component={OSCChatScreen}
              options={{
                headerShown: true,
                title: t('navigation.osc_chat'),
                headerBackTitle: t('navigation.back'),
                headerStyle: stackHeaderStyle,
                headerTintColor: stackHeaderTintColor,
              }}
            />
            <Stack.Screen
              name="OSCControl"
              component={OSCControlScreen}
              options={{
                headerShown: true,
                title: t('navigation.osc_control'),
                headerBackTitle: t('navigation.back'),
                headerStyle: stackHeaderStyle,
                headerTintColor: stackHeaderTintColor,
              }}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
              options={{
                headerShown: true,
                title: t('navigation.notifications'),
                headerBackTitle: t('navigation.back'),
                headerStyle: stackHeaderStyle,
                headerTintColor: stackHeaderTintColor,
              }}
            />
          </>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
