import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {Pressable, RefreshControl, StyleSheet, View} from 'react-native';
import FastImage from 'react-native-fast-image'; // 用于预加载
import {ActivityIndicator, Button, Card, Chip, Searchbar, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {useNavigation} from '@react-navigation/native';
import {FlashList} from '@shopify/flash-list';

import ProfileImage, {extractProfileImageProps} from '@/components/ProfileImage';
import {useAppTheme} from '@/hooks/useAppTheme';
import {useFeedStore} from '@/store/feed';
import {useFriendStore} from '@/store/friend';
import {useWorldStore} from '@/store/world';
import type {Friend as BaseFriend} from '@/types/friend';
import type {FriendsScreenNavigationProp} from '@/types/navigation'
import {sortFriendsByPriority} from '@/utils/friendSort';
import {extractWorldId,parseVRChatLocation} from '@/utils/location';
import {logger} from '@/utils/logger';

const MODULE = 'FriendsScreen';

// 扩展Friend类型，添加运行时字段
interface Friend extends BaseFriend {
  worldName?: string;
  isFriend?: boolean; // store会添加这个字段
}

type FriendFilter = 'online' | 'offline' | 'all';

export default function FriendsScreen() {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const navigation = useNavigation<FriendsScreenNavigationProp>();
  const {
    friends,
    onlineFriends,
    offlineFriends,
    loading,
    error,
    fetchFriends,
    getOnlineCount,
    getOfflineCount,
    getTotalCount,
    getAllFriends,
  } = useFriendStore();
  const {getCachedWorld, getWorlds} = useWorldStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<FriendFilter>('online');
  const [refreshing, setRefreshing] = useState(false);
  const [_loadingWorlds, setLoadingWorlds] = useState(false);
  const [enrichedFriends, setEnrichedFriends] = useState<Friend[]>([]);

  // 缓存好友对象以避免不必要的重新渲染
  const friendCacheRef = useRef<Map<string, Friend>>(new Map());

  // 新增：收藏相关方法
  const toggleFavorite = useFriendStore(state => state.toggleFavorite);
  const favorites = useFriendStore(state => state.favorites); // 订阅favorites数组以触发更新

  // 新增：从全局 feed store 获取实时用户状态方法
  const {getUserState} = useFeedStore();

  // 从location解析worldId
  const parseWorldId = (location?: string): string | null => {
    if (!location || location === 'offline' || location === 'private') {
      return null;
    }
    return extractWorldId(location);
  };

  // 获取世界名称 - 使用全局缓存（VRCX模式）
  useEffect(() => {
    const enrichFriends = async () => {
      // 根据filter选择不同的数据源
      let currentFriends: Friend[] = [];
      if (filter === 'online') {
        currentFriends = onlineFriends;
      } else if (filter === 'offline') {
        currentFriends = offlineFriends;
      } else {
        currentFriends = getAllFriends();
      }

      if (currentFriends.length === 0) {
        setEnrichedFriends([]);
        friendCacheRef.current.clear(); // 清空缓存
        return;
      }

      // UI即时反馈策略：优先使用缓存对象零延迟更新；当关键字段完全匹配时直接复用对象引用，降低列表 diff 与重渲成本
      let reusedCount = 0; // 统计复用的对象数量
      const immediateEnriched = currentFriends.map(friend => {
        const cachedFriend = friendCacheRef.current.get(friend.id);

        // 如果缓存中有相同数据的对象，直接复用
        if (
          cachedFriend &&
          cachedFriend.displayName === friend.displayName &&
          cachedFriend.status === friend.status &&
          cachedFriend.location === friend.location &&
          cachedFriend.currentAvatarThumbnailImageUrl ===
            friend.currentAvatarThumbnailImageUrl
        ) {
          reusedCount++;
          return cachedFriend; // 复用对象，保持引用稳定
        }

        // 创建新对象
        const worldId = parseWorldId(friend.location);
        const cachedWorld = worldId ? getCachedWorld(worldId) : null;

        const enrichedFriend = {
          ...friend,
          worldName: cachedWorld?.name,
        };

        // 缓存新对象
        friendCacheRef.current.set(friend.id, enrichedFriend);
        return enrichedFriend;
      });

      // 应用智能排序（VRCM模式）
      const sortedImmediate = sortFriendsByPriority(immediateEnriched);
      setEnrichedFriends(sortedImmediate);
      logger.info(MODULE, 'Immediate display', {
        totalFriends: currentFriends.length,
        reusedCount,
        newCount: currentFriends.length - reusedCount
      });

      // 调试：打印前5个好友的排序关键字段
      if (sortedImmediate.length > 0) {
        logger.debug(MODULE, 'Top 5 sorted friends', {
          friends: sortedImmediate.slice(0, 5).map((f, i) => ({
            rank: i + 1,
            displayName: f.displayName,
            status: f.status,
            location: f.location?.substring(0, 30) || 'N/A'
          }))
        });
      }

      // Phase 2: 提取需要请求的唯一worldId（使用reduce优化性能）
      const uniqueWorldIds = currentFriends.reduce((set, f) => {
        const id = parseWorldId(f.location);
        if (id !== null) set.add(id);
        return set;
      }, new Set<string>());

      const uncachedWorldIds = Array.from(uniqueWorldIds).filter(id => !getCachedWorld(id));

      if (uncachedWorldIds.length === 0) {
        setLoadingWorlds(false);
        return;
      }

      setLoadingWorlds(true);

      // Phase 3: 顺序请求未缓存的世界（避免429）
      try {
        await getWorlds(uncachedWorldIds);

        // 请求完成后，再次更新UI（复用缓存对象）
        const finalEnriched = currentFriends.map(friend => {
          const cachedFriend = friendCacheRef.current.get(friend.id);

          // 尝试更新worldName但保持对象引用
          const worldId = parseWorldId(friend.location);
          const cachedWorld = worldId ? getCachedWorld(worldId) : null;
          const newWorldName = cachedWorld?.name;

          // 如果worldName没变化，直接返回缓存对象
          if (cachedFriend && cachedFriend.worldName === newWorldName) {
            return cachedFriend;
          }

          // 创建新对象并缓存
          const enrichedFriend = {
            ...friend,
            worldName: newWorldName,
          };
          friendCacheRef.current.set(friend.id, enrichedFriend);
          return enrichedFriend;
        });

        // 应用智能排序
        const sortedFinal = sortFriendsByPriority(finalEnriched);
        setEnrichedFriends(sortedFinal);

        // 调试：打印更新后的前5个好友
        if (sortedFinal.length > 0) {
          logger.debug(MODULE, 'Final top 5 sorted friends', {
            friends: sortedFinal.slice(0, 5).map((f, i) => ({
              rank: i + 1,
              displayName: f.displayName,
              status: f.status,
              worldName: f.worldName || 'N/A'
            }))
          });
        }
      } catch (error) {
        logger.error(MODULE, 'Batch world fetch failed', error);
      } finally {
        setLoadingWorlds(false);
      }
    };

    enrichFriends();
  }, [onlineFriends, offlineFriends, filter, getCachedWorld, getWorlds, getAllFriends]);

  // 头像资源预热：预加载前 20 位可见好友的头像以降低首屏闪烁与等待时间
  useEffect(() => {
    if (enrichedFriends.length === 0) return;

    // 预加载前20个好友的头像（优先加载可见区域）
    const imagesToPreload = enrichedFriends
      .slice(0, 20)
      .map(friend => ({
        uri:
          friend.profilePicOverride ||
          friend.currentAvatarThumbnailImageUrl ||
          friend.currentAvatarImageUrl ||
          friend.userIcon ||
          '',
        priority: FastImage.priority.high,
      }))
      .filter(img => img.uri && img.uri.startsWith('http'));

    if (imagesToPreload.length > 0) {
      FastImage.preload(imagesToPreload);
      logger.debug(MODULE, 'Preloading avatar images', {count: imagesToPreload.length});
    }
  }, [enrichedFriends]);

  // 使用useMemo稳定filteredFriends引用，避免不必要的重新渲染
  const filteredFriends = useMemo(() => {
    return enrichedFriends.filter((friend: Friend) =>
      friend.displayName.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [enrichedFriends, searchQuery]);

  // 根据filter切换获取不同状态的好友
  useEffect(() => {
    const offline =
      filter === 'offline' ? true : filter === 'online' ? false : undefined;
    fetchFriends({n: 100, offset: 0, offline});
  }, [filter, fetchFriends]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const offline =
        filter === 'offline' ? true : filter === 'online' ? false : undefined;
      await fetchFriends({n: 100, offset: 0, offline});
    } finally {
      setRefreshing(false);
    }
  }, [fetchFriends, filter]);

  // filteredFriends已在上面用useMemo定义，此处删除重复定义

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return theme.colors.statusIndicator.active;
      case 'join me':
        return theme.colors.statusIndicator.joinMe;
      case 'ask me':
        return theme.colors.statusIndicator.askMe;
      case 'busy':
        return theme.colors.statusIndicator.busy;
      default:
        return theme.colors.statusIndicator.offline;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return 'radiobox-marked';
      case 'join me':
        return 'account-multiple-plus';
      case 'ask me':
        return 'help-circle-outline';
      case 'busy':
        return 'minus-circle';
      default:
        return 'radiobox-blank';
    }
  };

  const parseLocation = (location: string) => {
    if (!location || location === 'offline' || location === 'private') {
      return null;
    }

    // location 格式: wrld_xxx:12345~private(usr_xxx)~region(us)
    const parsed = parseVRChatLocation(location);
    if (!parsed) {
      return null;
    }

    const worldId = parsed.worldId;
    const instancePart = parsed.instanceId;

    // 解析实例类型
    let instanceType = t('friends.instance_type.public');
    if (instancePart.includes('~private')) {
      instanceType = t('friends.instance_type.private');
    } else if (instancePart.includes('~friends')) {
      instanceType = t('friends.instance_type.friends_plus');
    } else if (instancePart.includes('~hidden')) {
      instanceType = t('friends.instance_type.friends');
    } else if (instancePart.includes('~group')) {
      instanceType = t('friends.instance_type.group');
    }

    return {worldId, instanceType};
  };

  // 渲染回调稳定化：使用 useCallback 固定 renderFriendItem 引用，避免列表重复渲染与子项重挂载
  const renderFriendItem = useCallback(
    ({item}: {item: Friend}) => {
      const realtime = getUserState(item.id);
      const isInGame = !!(((realtime?.location && realtime?.location !== 'offline') || (item.location && item.location !== 'offline')));
      const isOnline = (realtime?.isOnline ?? (item.status === 'active' || isInGame));
      const presenceLabel = isInGame ? t('friends.in_game') : isOnline ? t('friends.in_web') : t('common.offline');
      const presenceColor = isInGame ? theme.colors.statusIndicator.active : isOnline ? theme.colors.statusIndicator.joinMe : theme.colors.statusIndicator.offline;
      const presenceIcon = isInGame ? 'gamepad-variant' : isOnline ? 'web' : 'minus-circle';

      const isFavorite = favorites.includes(item.id);
      return (
        <Pressable
          onPress={() => navigation.navigate('UserProfile', {userId: item.id})}
        >
          <Card style={styles.friendCard}>
            <Card.Content style={styles.friendContent}>
              <View style={styles.friendInfo}>
                <ProfileImage
                  size={48}
                  style={styles.avatar}
                  {...extractProfileImageProps(item)}
                />
                <View style={styles.friendDetails}>
                  <Text variant="titleMedium" style={styles.friendName}>
                    {item.displayName}
                  </Text>
                  <View style={styles.statusContainer}>
                    <Icon
                      name={getStatusIcon(item.status)}
                      size={16}
                      color={getStatusColor(item.status)}
                    />
                    <Text style={[styles.statusText, {color: getStatusColor(item.status)}]}>
                      {item.status}
                    </Text>
                  </View>
                  <Chip
                    icon={presenceIcon}
                    style={[styles.presenceChip, {backgroundColor: theme.colors.surfaceVariant}]}
                    textStyle={[styles.presenceChipText, {color: presenceColor}]}
                  >
                    {presenceLabel}
                  </Chip>
                  {item.statusDescription && (
                    <Text variant="bodySmall" style={[styles.statusDescription, {color: theme.colors.text.secondary}]}>
                      {item.statusDescription}
                    </Text>
                  )}
                  {item.location && item.location !== 'offline' && item.location !== 'private' && (() => {
                    const locationInfo = parseLocation(item.location);
                    if (!locationInfo) return null;
                    const displayText = item.worldName ? `${item.worldName} • ${locationInfo.instanceType}` : locationInfo.instanceType;
                    return (
                      <View style={styles.locationContainer}>
                        <Icon name="map-marker" size={14} color={theme.colors.text.secondary} />
                        <Text style={[styles.locationText, {color: theme.colors.text.secondary}]}>{displayText}</Text>
                      </View>
                    );
                  })()}
                </View>
              </View>
              <View style={styles.friendActions}>
                <Pressable onPress={() => toggleFavorite(item.id)} accessibilityRole="button" accessibilityLabel={isFavorite ? t('friends.unfavorite') : t('friends.favorite')} hitSlop={8}>
                  <Icon name={isFavorite ? 'star' : 'star-outline'} size={24} color={isFavorite ? theme.colors.warning : theme.colors.neutral} />
                </Pressable>
              </View>
            </Card.Content>
          </Card>
        </Pressable>
      );
    }, [getUserState, favorites, toggleFavorite, navigation, t, theme]
  );

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      {/* Tab切换 */}
      <View style={[styles.tabContainer, {backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider}]}>
        <Pressable
          style={[styles.tab, filter === 'online' && [styles.tabActive, {backgroundColor: theme.colors.primaryLight}]]}
          onPress={() => setFilter('online')}>
          <Icon
            name="account-check"
            size={20}
            color={filter === 'online' ? theme.colors.primary : theme.colors.text.secondary}
          />
          <Text
            style={[
              styles.tabText,
              {color: theme.colors.text.secondary},
              filter === 'online' && [styles.tabTextActive, {color: theme.colors.primary}],
            ]}>
            {t('friends.online')} ({getOnlineCount()})
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tab, filter === 'offline' && [styles.tabActive, {backgroundColor: theme.colors.primaryLight}]]}
          onPress={() => setFilter('offline')}>
          <Icon
            name="account-off"
            size={20}
            color={filter === 'offline' ? theme.colors.primary : theme.colors.text.secondary}
          />
          <Text
            style={[
              styles.tabText,
              {color: theme.colors.text.secondary},
              filter === 'offline' && [styles.tabTextActive, {color: theme.colors.primary}],
            ]}>
            {t('common.offline')} ({getOfflineCount()})
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tab, filter === 'all' && [styles.tabActive, {backgroundColor: theme.colors.primaryLight}]]}
          onPress={() => setFilter('all')}>
          <Icon
            name="account-multiple"
            size={20}
            color={filter === 'all' ? theme.colors.primary : theme.colors.text.secondary}
          />
          <Text
            style={[styles.tabText, {color: theme.colors.text.secondary}, filter === 'all' && [styles.tabTextActive, {color: theme.colors.primary}]]}>
            {t('friends.all')} ({getTotalCount()})
          </Text>
        </Pressable>
      </View>

      <Searchbar
        placeholder={t('friends.search_placeholder')}
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchbar}
        icon="magnify"
        clearIcon="close"
      />

      {loading && !refreshing && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <Text style={[styles.loadingText, {color: theme.colors.text.secondary}]}>{t('common.loading')}</Text>
        </View>
      )}

      {error && (
        <View style={styles.errorContainer}>
          <Icon name="alert-circle-outline" size={48} color={theme.colors.error} />
          <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
          <Button
            mode="contained"
            onPress={() => {
              const offline =
                filter === 'offline'
                  ? true
                  : filter === 'online'
                    ? false
                    : undefined;
              fetchFriends({n: 100, offset: 0, offline});
            }}>
            {t('common.retry')}
          </Button>
        </View>
      )}

      <FlashList
        data={filteredFriends}
        keyExtractor={(item: Friend) => item.id}
        renderItem={renderFriendItem}
        // 虚拟列表稳定性参数：关闭 removeClippedSubviews 防止首项裁剪出现空白；统一 getItemType 以提升视图回收与复用效率
        removeClippedSubviews={false} // 避免首项在初次渲染时被裁剪导致出现空行
        drawDistance={500} // 增加预渲染距离，确保图片有足够时间加载
        getItemType={() => 'friend'} // 所有项目类型一致，便于 FlashList 执行视图复用与回收
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          !loading && !error ? (
            <View style={styles.emptyContainer}>
              <Icon name="account-multiple-outline" size={64} color={theme.colors.neutral} />
              <Text style={[styles.emptyText, {color: theme.colors.text.secondary}]}>
                {searchQuery ? t('friends.no_results') : t('friends.no_friends')}
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          friends.length > 0 && !searchQuery ? (
            <View style={styles.footerContainer}>
              <Button
                mode="outlined"
                onPress={() => {
                  const offline =
                    filter === 'offline'
                      ? true
                      : filter === 'online'
                        ? false
                        : undefined;
                  fetchFriends({n: 50, offset: friends.length, offline});
                }}
                loading={loading}
                disabled={loading}>
                {t('common.load_more')}
              </Button>
            </View>
          ) : null
        }
        ListHeaderComponent={<View style={styles.listHeader} />}
        contentContainerStyle={styles.listContent}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    elevation: 2,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  tabActive: {
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  tabTextActive: {
    fontWeight: '600',
  },
  searchbar: {
    margin: 16,
    elevation: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    textAlign: 'center',
    marginVertical: 16,
  },
  friendCard: {
    marginHorizontal: 16,
    marginVertical: 4,
    elevation: 2,
  },
  friendContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    marginRight: 12,
  },
  friendDetails: {
    flex: 1,
  },
  friendName: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '500',
  },
  statusDescription: {
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    fontSize: 12,
  },
  friendActions: {
    marginLeft: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    minHeight: 200,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
  footerContainer: {
    padding: 16,
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 16,
  },
  listHeader: {
    height: 8,
  },
  presenceChip: {
    // 标签排版与字形适配：通过最小高度与内边距控制，避免不同字体与屏幕密度下中文文本发生裁切
    alignItems: 'center',
    paddingVertical: 4,
    minHeight: 30,
    marginTop: 4,
  },
  presenceChipText: {
    fontSize: 13,
    includeFontPadding: false,
    lineHeight: 20,
  },
});
