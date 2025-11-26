import React, {useCallback, useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {Alert, Pressable, RefreshControl, StyleSheet, View} from 'react-native';
import {ActivityIndicator, Button, Card, Chip, Divider, Searchbar, Switch, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {FlashList} from '@shopify/flash-list';
import {formatDistanceToNow} from 'date-fns';
import {zhCN, enUS} from 'date-fns/locale';

import type {FeedItem, FeedType} from '@/api/feed';
import ProfileImage, {
  extractPreviousProfileImageProps,
  extractProfileImageProps,
} from '@/components/ProfileImage';
import {useAppTheme} from '@/hooks/useAppTheme';
import {useFeedStore} from '@/store/feed';
import {useFriendStore} from '@/store/friend';
import {useLanguageStore} from '@/store/language';

export default function FeedScreen() {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {language} = useLanguageStore();
  const {
    filteredItems,
    filters,
    favoritesOnly,
    searchQuery,
    loading,
    error,
    fetchFeed,
    setFilters,
    setFavoritesOnly,
    setSearchQuery,
    applyFilters,
  } = useFeedStore();
  const getIsFavorite = useFriendStore(state => state.getIsFavorite);
  const favorites = useFriendStore(state => state.favorites);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (favoritesOnly) {
      applyFilters();
    }
  }, [favorites, favoritesOnly, applyFilters]);

  useEffect(() => {
    fetchFeed({limit: 100});
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchFeed({limit: 100});
    } finally {
      setRefreshing(false);
    }
  }, [fetchFeed]);

  const getFeedTypeColor = (type: FeedType): string => {
    switch (type) {
      case 'GPS':
        return theme.colors.info;
      case 'Online':
        return theme.colors.success;
      case 'Offline':
        return theme.colors.neutral;
      case 'Status':
        return theme.colors.warning;
      case 'Avatar':
        return theme.colors.secondary;
      case 'Bio':
        return theme.colors.info;
      case 'Friend':
        return theme.colors.success;
      case 'Unfriend':
        return theme.colors.error;
      default:
        return theme.colors.neutral;
    }
  };

  const getFeedTypeIcon = (type: FeedType): string => {
    switch (type) {
      case 'GPS':
        return 'map-marker';
      case 'Online':
        return 'wifi';
      case 'Offline':
        return 'wifi-off';
      case 'Status':
        return 'chat';
      case 'Avatar':
        return 'account-circle';
      case 'Bio':
        return 'text-box';
      case 'Friend':
        return 'account-plus';
      case 'Unfriend':
        return 'account-remove';
      default:
        return 'information';
    }
  };

  const getFeedTypeName = (type: FeedType): string => {
    switch (type) {
      case 'GPS':
        return t('feed.types.location');
      case 'Online':
        return t('feed.types.online');
      case 'Offline':
        return t('feed.types.offline');
      case 'Status':
        return t('feed.types.status');
      case 'Avatar':
        return t('feed.types.avatar');
      case 'Bio':
        return t('feed.types.bio');
      case 'Friend':
        return t('feed.types.friend');
      case 'Unfriend':
        return t('feed.types.unfriend');
      default:
        return type;
    }
  };

  const toggleFilter = (type: FeedType) => {
    if (filters.includes(type)) {
      setFilters(filters.filter(f => f !== type));
    } else {
      setFilters([...filters, type]);
    }
  };

  const showFeedDetail = (item: FeedItem) => {
    let message = '';
    switch (item.type) {
      case 'GPS':
        message = `${item.displayName}\n${t('feed.details.from')} ${item.previousLocation || t('common.unknown')}\n${t('feed.details.to')} ${item.location || t('common.unknown')}`;
        if (item.worldName) message += `\n${t('feed.details.world')}: ${item.worldName}`;
        if (item.groupName) message += `\n${t('feed.details.group')}: ${item.groupName}`;
        break;
      case 'Status':
        message = `${item.displayName}\n${t('feed.details.status_change')}:\n${item.previousStatusDescription || t('feed.details.no_status')}\n→\n${item.statusDescription || t('feed.details.no_status')}`;
        break;
      case 'Avatar':
        message = `${item.displayName}\n${t('feed.details.changed_avatar')}`;
        if (item.avatarName) message += `\n${t('feed.details.avatar_name')}: ${item.avatarName}`;
        break;
      case 'Bio':
        message = `${item.displayName}\n${t('feed.details.updated_bio')}:\n\n${item.bio || ''}`;
        break;
      case 'Online':
        message = `${item.displayName}\n${t('feed.details.went_online')}`;
        if (item.worldName) message += `\n${t('feed.details.location')}: ${item.worldName}`;
        break;
      case 'Offline':
        message = `${item.displayName}\n${t('feed.details.went_offline')}`;
        if (item.worldName) message += `\n${t('feed.details.last_location')}: ${item.worldName}`;
        break;
    }
    Alert.alert(t('feed.details.title'), message);
  };

  const renderFeedItem = ({item}: {item: FeedItem}) => {
    const isFav = getIsFavorite(item.userId);
    return (
      <Card style={[styles.feedCard, {backgroundColor: theme.colors.surface}]} onPress={() => showFeedDetail(item)}>
        <Card.Content style={styles.feedContent}>
          <View style={styles.feedHeader}>
            <View style={styles.userInfo}>
              <ProfileImage
                size={40}
                {...extractProfileImageProps(item)}
                style={styles.avatar}
              />
              <View style={styles.userDetails}>
                <View style={styles.nameRow}>
                  <Text variant="titleSmall" style={styles.displayName}>
                    {item.displayName}
                  </Text>
                  {isFav && <Icon name="star" size={16} color={theme.colors.warning} />}
                </View>
                <Text variant="bodySmall" style={[styles.time, {color: theme.colors.text.secondary}]}>
                  {formatDistanceToNow(new Date(item.created_at), {
                    locale: language === 'zh-CN' ? zhCN : enUS,
                    addSuffix: true,
                  })}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.typeTag,
                {borderColor: getFeedTypeColor(item.type)},
              ]}>
              <Icon
                name={getFeedTypeIcon(item.type)}
                size={16}
                color={getFeedTypeColor(item.type)}
              />
              <Text
                style={[
                  styles.typeTagText,
                  {color: getFeedTypeColor(item.type)},
                ]}>
                {getFeedTypeName(item.type)}
              </Text>
            </View>
          </View>

          <Divider style={styles.divider} />

          {item.type === 'GPS' && (
            <View style={styles.feedBody}>
              {item.previousLocation && (
                <View style={styles.locationChange}>
                  <Icon name="map-marker" size={16} color={theme.colors.text.secondary} />
                  <Text variant="bodySmall" style={[styles.previousLocation, {color: theme.colors.text.secondary}]}>
                    {item.worldName || item.previousLocation}
                  </Text>
                </View>
              )}
              {item.location && (
                <View style={styles.locationChange}>
                  <Icon name="arrow-right" size={16} color={theme.colors.info} />
                  <Text variant="bodyMedium" style={[styles.currentLocation, {color: theme.colors.info}]}>
                    {item.worldName || item.location}
                  </Text>
                </View>
              )}
              {item.groupName && (
                <Chip icon="account-group" style={[styles.groupChip, {backgroundColor: theme.colors.surfaceVariant}]} compact>
                  {item.groupName}
                </Chip>
              )}
            </View>
          )}

          {item.type === 'Online' && (
            <View style={styles.feedBody}>
              <Text variant="bodyMedium">{t('feed.went_online')}</Text>
              {item.worldName && (
                <View style={styles.locationInfo}>
                  <Icon name="map-marker" size={16} color={theme.colors.text.secondary} />
                  <Text variant="bodySmall" style={[styles.worldName, {color: theme.colors.text.secondary}]}>
                    {item.worldName}
                  </Text>
                </View>
              )}
            </View>
          )}

          {item.type === 'Offline' && (
            <View style={styles.feedBody}>
              <Text variant="bodyMedium">{t('feed.went_offline')}</Text>
              {item.worldName && (
                <Text variant="bodySmall" style={[styles.lastWorld, {color: theme.colors.text.secondary}]}>
                  {t('feed.last_location')}: {item.worldName}
                </Text>
              )}
            </View>
          )}

          {item.type === 'Status' && (
            <View style={styles.feedBody}>
              {item.previousStatusDescription && (
                <Text
                  variant="bodySmall"
                  style={[styles.previousStatus, {color: theme.colors.text.secondary}]}
                  numberOfLines={2}>
                  {item.previousStatusDescription}
                </Text>
              )}
              <View style={styles.statusChange}>
                <Icon name="arrow-right" size={16} color={theme.colors.warning} />
                <Text variant="bodyMedium" style={[styles.currentStatus, {color: theme.colors.warning}]}>
                  {item.statusDescription || t('feed.no_status')}
                </Text>
              </View>
            </View>
          )}

          {item.type === 'Avatar' && (
            <View style={styles.feedBody}>
              <Text variant="bodyMedium" style={styles.avatarChange}>
                {t('feed.changed_avatar')}
              </Text>
              {item.avatarName && (
                <Text variant="bodySmall" style={[styles.avatarName, {color: theme.colors.text.secondary}]}>
                  {item.avatarName}
                </Text>
              )}
              <View style={styles.avatarPreview}>
                {item.previousCurrentAvatarThumbnailImageUrl && (
                  <ProfileImage
                    size={80}
                    {...extractPreviousProfileImageProps(item)}
                    style={styles.avatarThumb}
                  />
                )}
                {item.currentAvatarThumbnailImageUrl && (
                  <>
                    <Icon name="arrow-right" size={20} color={theme.colors.secondary} />
                    <ProfileImage
                      size={80}
                      {...extractProfileImageProps(item)}
                      style={styles.avatarThumb}
                    />
                  </>
                )}
              </View>
            </View>
          )}

          {item.type === 'Bio' && (
            <View style={styles.feedBody}>
              <Text variant="bodyMedium" style={styles.bioChange}>
                {t('feed.updated_bio')}
              </Text>
              {item.bio && (
                <Text
                  variant="bodySmall"
                  style={[styles.bioText, {color: theme.colors.text.secondary, backgroundColor: theme.colors.surfaceVariant}]}
                  numberOfLines={3}>
                  {item.bio}
                </Text>
              )}
            </View>
          )}
        </Card.Content>
      </Card>
    );
  };

  if (loading && !refreshing && filteredItems.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
        <Text style={[styles.loadingText, {color: theme.colors.text.secondary}]}>{t('feed.loading')}</Text>
      </View>
    );
  }

  if (error && filteredItems.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Icon name="alert-circle-outline" size={48} color={theme.colors.error} />
        <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
        <Button mode="contained" onPress={() => fetchFeed()}>
          {t('common.retry')}
        </Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <View style={[styles.header, {backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider}]}>
        <View style={styles.headerRow}>
          <Searchbar
            placeholder={t('feed.search_placeholder')}
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={[styles.searchBar, {backgroundColor: theme.colors.surfaceVariant}]}
          />
          <View style={styles.favoritesSwitch}>
            <Icon
              name={favoritesOnly ? 'star' : 'star-outline'}
              size={20}
              color={favoritesOnly ? theme.colors.warning : theme.colors.text.secondary}
            />
            <Switch value={favoritesOnly} onValueChange={setFavoritesOnly} />
          </View>
        </View>
        <View style={styles.filterChips}>
          {(['GPS', 'Online', 'Offline', 'Status', 'Avatar', 'Bio'] as FeedType[]).map(type => (
            <Pressable
              key={type}
              style={[
                styles.filterButton,
                {borderColor: theme.colors.outline},
                filters.includes(type) && [styles.filterButtonActive, {borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight}],
              ]}
              onPress={() => toggleFilter(type)}>
              <Icon
                name={getFeedTypeIcon(type)}
                size={16}
                color={filters.includes(type) ? theme.colors.primary : theme.colors.text.secondary}
              />
              <Text
                style={[
                  styles.filterButtonText,
                  {color: theme.colors.text.secondary},
                  filters.includes(type) && [styles.filterButtonTextActive, {color: theme.colors.primary}],
                ]}>
                {getFeedTypeName(type)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlashList
        data={filteredItems}
        renderItem={renderFeedItem}
        keyExtractor={(item) => item.id}
        removeClippedSubviews={false}
        drawDistance={500}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="timeline" size={64} color={theme.colors.neutral} />
            <Text style={[styles.emptyText, {color: theme.colors.text.secondary}]}>
              {searchQuery || filters.length > 0
                ? t('feed.no_results')
                : t('feed.no_feed')}
            </Text>
            <Text style={[styles.emptyHint, {color: theme.colors.text.disabled}]}>{t('feed.hint')}</Text>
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
  header: {
    padding: 16,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  searchBar: {
    flex: 1,
    elevation: 0,
  },
  favoritesSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  filterChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterButtonActive: {
  },
  filterButtonText: {
    fontSize: 13,
  },
  filterButtonTextActive: {
    fontWeight: '500',
  },
  filterChip: {
    height: 32,
  },
  filterChipText: {
    marginVertical: 0,
    lineHeight: 18,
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
  feedCard: {
    marginBottom: 12,
    elevation: 2,
    borderRadius: 12,
  },
  feedContent: {
    padding: 12,
  },
  feedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  userInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  avatar: {
    marginRight: 12,
  },
  userDetails: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  displayName: {
    fontWeight: 'bold',
  },
  time: {
    marginTop: 2,
  },
  typeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  typeTagText: {
    fontSize: 13,
    fontWeight: '500',
  },
  divider: {
    marginVertical: 12,
  },
  feedBody: {
    gap: 8,
  },
  locationChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previousLocation: {
    textDecorationLine: 'line-through',
  },
  currentLocation: {
    fontWeight: '500',
  },
  groupChip: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  worldName: {
  },
  lastWorld: {
    fontStyle: 'italic',
  },
  statusChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previousStatus: {
    fontStyle: 'italic',
  },
  currentStatus: {
  },
  avatarChange: {
    fontWeight: '500',
  },
  avatarName: {
  },
  avatarPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  avatarThumb: {
  },
  bioChange: {
    fontWeight: '500',
  },
  bioText: {
    lineHeight: 20,
    padding: 8,
    borderRadius: 8,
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
  emptyHint: {
    marginTop: 8,
    fontSize: 14,
  },
});
