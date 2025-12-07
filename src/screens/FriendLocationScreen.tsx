import React, {useCallback, useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {RefreshControl, StyleSheet, View} from 'react-native';
import {ActivityIndicator, Avatar, Button, Card, Chip, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {FlashList} from '@shopify/flash-list';

import ProfileImage from '@/components/ProfileImage';
import {useAppTheme} from '@/hooks/useAppTheme';
import {useFriendStore} from '@/store/friend';
import type {FriendLocationScreenNavigationProp} from '@/types/navigation';
import {extractWorldId} from '@/utils/location';

interface LocationGroup {
  worldName: string;
  instanceId: string;
  friends: Array<{
    id: string;
    displayName: string;
    currentAvatarThumbnailImageUrl?: string;
    userIcon?: string;
  }>;
}

export default function FriendLocationScreen({navigation}: {navigation: FriendLocationScreenNavigationProp}) {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {friends, loading, error, fetchFriends} = useFriendStore();
  const [refreshing, setRefreshing] = useState(false);
  const [locationGroups, setLocationGroups] = useState<LocationGroup[]>([]);

  useEffect(() => {
    fetchFriends({n: 100});
  }, [fetchFriends]);

  useEffect(() => {
    // 按位置分组好友
    const groups: Record<string, LocationGroup> = {};

    friends
      .filter(friend => friend.location && friend.location !== 'offline')
      .forEach(friend => {
        const locationKey = friend.location || 'unknown';
        if (!groups[locationKey]) {
          groups[locationKey] = {
            worldName: extractWorldName(friend.location || ''),
            instanceId: friend.location || '',
            friends: [],
          };
        }
        groups[locationKey].friends.push({
          id: friend.id,
          displayName: friend.displayName,
          currentAvatarThumbnailImageUrl: friend.currentAvatarThumbnailImageUrl,
          userIcon: friend.userIcon,
        });
      });

    // 按好友数量排序
    const sortedGroups = Object.values(groups).sort(
      (a, b) => b.friends.length - a.friends.length,
    );

    setLocationGroups(sortedGroups);
  }, [friends, t]);

  const extractWorldName = (location: string): string => {
    if (!location || location === 'offline' || location === 'private') {
      return t('friend_location.private_instance');
    }
    // 简化处理，实际应该通过 worldId 获取世界名称
    return extractWorldId(location) || t('friend_location.unknown_world');
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchFriends({n: 100});
    } finally {
      setRefreshing(false);
    }
  }, [fetchFriends]);

  const renderLocationGroup = ({item}: {item: LocationGroup}) => {
    return (
      <Card style={[styles.locationCard, {backgroundColor: theme.colors.surface}]}>
        <Card.Content>
          <View style={styles.locationHeader}>
            <View style={styles.locationInfo}>
              <Icon name="earth" size={24} color={theme.colors.primary} />
              <View style={styles.locationText}>
                <Text variant="titleMedium" numberOfLines={1} style={{color: theme.colors.text.primary}}>
                  {item.worldName}
                </Text>
                <Text variant="bodySmall" style={[styles.instanceId, {color: theme.colors.text.tertiary}]}>
                  {item.instanceId}
                </Text>
              </View>
            </View>
            <Chip icon="account-multiple" style={[styles.countChip, {backgroundColor: theme.colors.primaryContainer}]}>
              {item.friends.length}
            </Chip>
          </View>

          <View style={styles.friendsContainer}>
            {item.friends.slice(0, 5).map(friend => (
              <View key={friend.id} style={[styles.friendItem, {borderColor: theme.colors.surface}]}>
                <ProfileImage
                  size={32}
                  thumbnailImageUrl={friend.currentAvatarThumbnailImageUrl}
                  userIcon={friend.userIcon}
                  style={[styles.friendAvatar, {backgroundColor: theme.colors.surfaceVariant}]}
                />
              </View>
            ))}
            {item.friends.length > 5 && (
              <View style={[styles.moreIndicator, {borderColor: theme.colors.surface}]}>
                <Avatar.Text
                  size={32}
                  label={`+${item.friends.length - 5}`}
                  style={[styles.moreAvatar, {backgroundColor: theme.colors.primaryContainer}]}
                />
              </View>
            )}
          </View>

          <View style={styles.friendsList}>
            {item.friends.map(friend => (
              <Chip
                key={friend.id}
                avatar={
                  <ProfileImage
                    size={24}
                    thumbnailImageUrl={friend.currentAvatarThumbnailImageUrl}
                    userIcon={friend.userIcon}
                  />
                }
                style={[styles.friendChip, {backgroundColor: theme.colors.surfaceVariant}]}
                onPress={() =>
                  navigation.navigate('UserProfile', {userId: friend.id})
                }>
                {friend.displayName}
              </Chip>
            ))}
          </View>
        </Card.Content>
      </Card>
    );
  };

  if (loading && !refreshing && locationGroups.length === 0) {
    return (
      <View style={[styles.centerContainer, {backgroundColor: theme.colors.background}]}>
        <ActivityIndicator size="large" />
        <Text style={[styles.loadingText, {color: theme.colors.text.secondary}]}>{t('friend_location.loading')}</Text>
      </View>
    );
  }

  if (error && locationGroups.length === 0) {
    return (
      <View style={[styles.centerContainer, {backgroundColor: theme.colors.background}]}>
        <Icon name="alert-circle-outline" size={48} color={theme.colors.error} />
        <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
        <Button mode="contained" onPress={() => fetchFriends({n: 100})}>
          {t('common.retry')}
        </Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <View style={[styles.summary, {backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border}]}>
        <View style={styles.summaryItem}>
          <Icon name="public" size={20} color={theme.colors.primary} />
          <Text variant="bodyMedium" style={{color: theme.colors.text.primary}}>{t('friend_location.worlds_count', {count: locationGroups.length})}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Icon name="account-group" size={20} color={theme.colors.primary} />
          <Text variant="bodyMedium" style={{color: theme.colors.text.primary}}>
            {t('friend_location.online_friends_count', {count: friends.filter(f => f.location && f.location !== 'offline').length})}
          </Text>
        </View>
      </View>

      <FlashList
        data={locationGroups}
        renderItem={renderLocationGroup}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="map-marker-off" size={64} color={theme.colors.neutral} />
            <Text style={[styles.emptyText, {color: theme.colors.text.tertiary}]}>{t('friend_location.empty')}</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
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
    padding: 20,
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    borderBottomWidth: 1,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorText: {
    marginTop: 16,
    marginBottom: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  locationCard: {
    marginBottom: 16,
    elevation: 2,
  },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationText: {
    flex: 1,
  },
  instanceId: {
    fontSize: 11,
    marginTop: 2,
  },
  countChip: {
  },
  friendsContainer: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: -8,
  },
  friendItem: {
    borderWidth: 2,
    borderRadius: 16,
  },
  friendAvatar: {
  },
  moreIndicator: {
    borderWidth: 2,
    borderRadius: 16,
  },
  moreAvatar: {
  },
  friendsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  friendChip: {
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
});
