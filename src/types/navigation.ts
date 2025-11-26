/**
 * React Navigation 类型定义
 */

import type {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import type {CompositeNavigationProp} from '@react-navigation/native';
import type {RouteProp} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
  Settings: undefined;
  UserProfile: {userId: string};
  WorldDetail: {worldId: string};
  MyProfile: undefined;
  OSCChat: undefined;
  OSCControl: undefined;
  FriendLocation: undefined;
  Notifications: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Friends: undefined;
  Worlds: undefined;
  Feed: undefined;
  Search: undefined;
};

export type RootStackNavigationProp = StackNavigationProp<RootStackParamList>;

// Settings 在 RootStack 中声明，因此其 NavigationProp 来自 RootStack
export type SettingsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Settings'>;
export type SettingsScreenRouteProp = RouteProp<RootStackParamList, 'Settings'>;

// SearchScreen 在 Tab 中，但需要能 navigate 到 RootStack 的 UserProfile
export type SearchScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Search'>,
  StackNavigationProp<RootStackParamList>
>;
export type SearchScreenRouteProp = RouteProp<MainTabParamList, 'Search'>;

export type UserProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'UserProfile'>;
export type UserProfileScreenRouteProp = RouteProp<RootStackParamList, 'UserProfile'>;

export type WorldDetailScreenNavigationProp = StackNavigationProp<RootStackParamList, 'WorldDetail'>;
export type WorldDetailScreenRouteProp = RouteProp<RootStackParamList, 'WorldDetail'>;

export type FriendLocationScreenNavigationProp = StackNavigationProp<RootStackParamList, 'FriendLocation'>;

export type HomeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  StackNavigationProp<RootStackParamList>
>;

export type FriendsScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Friends'>,
  StackNavigationProp<RootStackParamList>
>;

export type WorldsScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Worlds'>,
  StackNavigationProp<RootStackParamList>
>;
