import React, {useEffect} from 'react';
import {useTranslation} from 'react-i18next';

import {Linking, ScrollView, StyleSheet, View} from 'react-native';
import {Button, Card, Chip, Divider, List, Surface, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
// 顶层稳定的 List.Icon 渲染函数，避免不稳定的嵌套组件
const LeftCog = (props: any) => <List.Icon {...props} icon="cog" />;
const RightChevron = (props: any) => <List.Icon {...props} icon="chevron-right" />;
import {format} from 'date-fns';
import {zhCN, enUS} from 'date-fns/locale';

import ProfileImage, {extractProfileImageProps} from '@/components/ProfileImage';
import {useAuthStore} from '@/store/auth';
import {useFeedStore} from '@/store/feed';
import {type User,useUserStore} from '@/store/user';
import type {UserProfileScreenNavigationProp, UserProfileScreenRouteProp} from '@/types/navigation';
import {logger} from '@/utils/logger';
import {useAppTheme} from '@/hooks/useAppTheme';

const MODULE = 'UserProfileScreen';

interface UserProfileScreenProps {
  navigation: UserProfileScreenNavigationProp;
  route: UserProfileScreenRouteProp;
}

export default function UserProfileScreen({
  navigation,
  route,
}: UserProfileScreenProps) {
  const {t, i18n} = useTranslation();
  const {theme} = useAppTheme();
  const {user: currentUser} = useAuthStore();
  const {currentUser: profileUser, fetchUserById} = useUserStore();
  const userId = route.params?.userId;

  // 资料归属判定：比较路由参数与当前登录用户 ID，用于区分"我的资料"与"他人资料"的渲染与数据来源
  const isOwnProfile = userId === currentUser?.id;

  // 数据选择策略：我的资料使用 currentUser；他人资料使用 profileUser，以保证渲染与状态的一致性
  const user: User | null = isOwnProfile ? currentUser : profileUser;

  // 新增：获取实时状态（用于"在网页/在游戏中"显示）
  const {getUserState} = useFeedStore();
  const realtime = user ? getUserState(user.id) : null;
  const isInGame = !!((realtime?.location && realtime?.location !== 'offline') || (user?.location && user?.location !== 'offline'));
  const isOnline = realtime?.isOnline ?? (user?.state === 'active' || isInGame);
  const presenceLabel = isInGame ? t('user_profile.presence.in_game') : isOnline ? t('user_profile.presence.online') : t('user_profile.presence.offline');
  const presenceColor = isInGame ? theme.colors.success : isOnline ? theme.colors.info : theme.colors.neutral;
  const presenceIcon = isInGame ? 'gamepad-variant' : isOnline ? 'web' : 'minus-circle';

  useEffect(() => {
    // 请求策略：仅在查看他人资料时发起用户数据请求，避免对自身资料的重复请求
    if (userId && !isOwnProfile) {
      fetchUserById(userId);
    }
  }, [userId, isOwnProfile, fetchUserById]);

  useEffect(() => {
    // 调试：输出用户标签与计算后的信任等级，定位"高一级"问题来源
    if (__DEV__ && user) {
      logger.debug(MODULE, 'User tags debug', {tags: user.tags, trustRank: getTrustRank(user.tags)});
    }
  }, [user]);

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'active':
        return theme.colors.success;
      case 'join me':
        return theme.colors.info;
      case 'ask me':
        return theme.colors.warning;
      case 'busy':
        return theme.colors.error;
      default:
        return theme.colors.neutral;
    }
  };

  // 统一的信任等级计算（名称与颜色一体返回），避免颜色与名称来自不同函数造成错位
  const getTrustRank = (tags?: string[]) => {
    const defaultRank = {name: t('user_profile.trust_rank.visitor'), color: theme.colors.neutral, sort: 1};
    if (!tags || tags.length === 0) return defaultRank;
    // VRChat API 标签存在一档偏移：veteran→Trusted，trusted→Known，known→User，basic→New
    if (tags.includes('system_trust_veteran'))
      return {name: t('user_profile.trust_rank.trusted'), color: '#8143E6', sort: 5};
    if (tags.includes('system_trust_trusted'))
      return {name: t('user_profile.trust_rank.known'), color: '#FF7B42', sort: 4};
    if (tags.includes('system_trust_known'))
      return {name: t('user_profile.trust_rank.user'), color: '#2BCF5C', sort: 3};
    if (tags.includes('system_trust_basic'))
      return {name: t('user_profile.trust_rank.new_user'), color: '#1778FF', sort: 2};
    return defaultRank;
  };

  // 获取当前语言对应的 date-fns locale
  const getDateLocale = () => {
    return i18n.language === 'zh-CN' ? zhCN : enUS;
  };

  if (!user) {
    return (
      <View style={[styles.centerContainer, {backgroundColor: theme.colors.background}]}>
        <Text style={{color: theme.colors.text.primary}}>{t('user_profile.loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {/* 用户头部信息 */}
      <Surface style={[styles.header, {backgroundColor: theme.colors.surface}]}>
        <View style={styles.avatarContainer}>
          <ProfileImage
            size={120}
            {...extractProfileImageProps(user)}
            style={[styles.avatar, {borderColor: theme.colors.surface}]}
          />
          <View
            style={[
              styles.statusIndicator,
              {backgroundColor: getStatusColor(user.status), borderColor: theme.colors.surface},
            ]}
          />
        </View>
        <Text variant="headlineMedium" style={[styles.displayName, {color: theme.colors.text.primary}]}>
          {user.displayName}
        </Text>
        <View style={styles.badges}>
          <Chip
            icon="shield"
            style={[
              styles.trustChip,
              {backgroundColor: getTrustRank(user.tags).color},
            ]}
            textStyle={styles.trustChipText}>
            {getTrustRank(user.tags).name}
          </Chip>
          {user.status && (
            <Chip
              icon="circle"
              style={[styles.statusChip, {backgroundColor: theme.colors.surfaceVariant}]}
              textStyle={[
                styles.chipText,
                {color: getStatusColor(user.status)},
              ]}>
              {user.status}
            </Chip>
          )}
          {/* 新增：显示在网页/在游戏中状态 */}
          <Chip
            icon={presenceIcon}
            style={[styles.statusChip, {backgroundColor: theme.colors.surfaceVariant}]}
            textStyle={[
              styles.chipText,
              {color: presenceColor},
            ]}>
            {presenceLabel}
          </Chip>
        </View>
        {user.statusDescription && (
          <Text variant="bodyMedium" style={[styles.statusDescription, {color: theme.colors.text.secondary}]}>
            {user.statusDescription}
          </Text>
        )}
      </Surface>

      {/* 用户统计信息 */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Icon name="calendar-today" size={24} color={theme.colors.primary} />
              <Text variant="bodySmall" style={[styles.statLabel, {color: theme.colors.text.secondary}]}>
                {t('user_profile.join_date')}
              </Text>
              <Text variant="bodyMedium" style={[styles.statValue, {color: theme.colors.text.primary}]}>
                {format(new Date(user.date_joined || ''), 'P', {locale: getDateLocale()})}
              </Text>
            </View>
            <Divider style={styles.verticalDivider} />
            <View style={styles.statItem}>
              <Icon name="calendar-clock" size={24} color={theme.colors.primary} />
              <Text variant="bodySmall" style={[styles.statLabel, {color: theme.colors.text.secondary}]}>
                {t('user_profile.last_login')}
              </Text>
              <Text variant="bodyMedium" style={[styles.statValue, {color: theme.colors.text.primary}]}>
                {user.last_login ? format(new Date(user.last_login), 'Pp', {locale: getDateLocale()}) : '-'}
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Bio */}
      {user.bio && (
        <Card style={styles.card}>
          <Card.Title
            title={t('user_profile.bio')}
            left={(props: any) => <List.Icon {...props} icon="information-outline" />}
          />
          <Card.Content>
            <Text variant="bodyMedium" style={{color: theme.colors.text.primary}}>{user.bio}</Text>
          </Card.Content>
        </Card>
      )}

      {/* Bio Links */}
      {user.bioLinks && user.bioLinks.length > 0 && (
        <Card style={styles.card}>
          <Card.Title
            title={t('user_profile.links')}
            left={(props: any) => <List.Icon {...props} icon="link-variant" />}
          />
          <Card.Content>
            {user.bioLinks.map((link: string, index: number) => (
              <Button
                key={index}
                mode="outlined"
                icon="open-in-new"
                onPress={() => Linking.openURL(link)}
                style={styles.linkButton}>
                {link}
              </Button>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* 已移除：普通标签卡（非语言标签） */}

      {/* 语言标签 */}
      {user.tags && user.tags.some((t: string) => t.startsWith('language_')) && (
        <Card style={styles.card}>
          <Card.Title
            title={t('user_profile.languages')}
            left={(props: any) => <List.Icon {...props} icon="translate" />}
          />
          <Card.Content>
            <View style={styles.tagsContainer}>
              {user.tags
                .filter((tag: string) => tag.startsWith('language_'))
                .map((tag: string) => tag.replace('language_', ''))
                .map((code: string) => (
                  <Chip key={code} style={[styles.tag, {backgroundColor: theme.colors.surfaceVariant}]} textStyle={[styles.tagText, {color: theme.colors.text.primary}]}>
                    {code.toUpperCase()}
                  </Chip>
                ))}
            </View>
          </Card.Content>
        </Card>
      )}

      {/* 操作按钮 */}
      {!isOwnProfile && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.actions}>
              {user?.isFriend ? (
                // 已经是好友：仅保留删除好友（移除"发送消息"、"查看位置"）
                <Button
                  mode="outlined"
                  icon="account-remove"
                  style={styles.actionButton}
                  textColor={theme.colors.error}>
                  {t('user_profile.remove_friend')}
                </Button>
              ) : (
                // 不是好友：显示添加好友和发送邀请
                <>
                  <Button
                    mode="contained"
                    icon="account-plus"
                    style={styles.actionButton}>
                    {t('user_profile.add_friend')}
                  </Button>
                  <Button
                    mode="outlined"
                    icon="send"
                    style={styles.actionButton}>
                    {t('user_profile.send_invite')}
                  </Button>
                </>
              )}
            </View>
          </Card.Content>
        </Card>
      )}

      {isOwnProfile && (
        <Card style={styles.card}>
          <List.Item
            title={t('user_profile.more_settings')}
            description={t('user_profile.settings_description')}
            left={LeftCog}
            right={RightChevron}
            onPress={() => navigation.navigate('Settings')}
          />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    borderWidth: 4,
    elevation: 4,
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3,
  },
  displayName: {
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    alignItems: 'center',
    flexWrap: 'wrap', // 防止状态过多时挤出屏幕
  },
  trustChip: {
    height: 32,
    alignItems: 'center',
    paddingVertical: 0,
  },
  trustChipText: {
    color: '#fff',
    fontWeight: 'bold',
    includeFontPadding: false,
    lineHeight: 18,
  },
  statusChip: {
    height: 32,
    alignItems: 'center',
    paddingVertical: 0,
  },
  chipText: {
    includeFontPadding: false,
    lineHeight: 18,
  },
  statusDescription: {
    textAlign: 'center',
    fontStyle: 'italic',
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  statLabel: {
  },
  statValue: {
    fontWeight: 'bold',
  },
  verticalDivider: {
    width: 1,
    height: 60,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    height: 28,
    alignItems: 'center',
    paddingVertical: 0,
  },
  tagText: {
    includeFontPadding: false,
    fontSize: 13,
    lineHeight: 18,
  },
  linkButton: {
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
});
