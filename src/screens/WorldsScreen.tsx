import React, {useCallback, useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {RefreshControl, StyleSheet, View} from 'react-native';
import type {Source} from 'react-native-fast-image';
import FastImage from 'react-native-fast-image';
import {ActivityIndicator, Button, Card, Chip, Searchbar, SegmentedButtons, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {useNavigation} from '@react-navigation/native';
import {FlashList} from '@shopify/flash-list';

import type {World} from '@/api/world';
import {cookieManager} from '@/services/cookieManager';
import {useWorldStore} from '@/store/world';
import type {WorldsScreenNavigationProp} from '@/types/navigation';
import {useAppTheme} from '@/hooks/useAppTheme';

export default function WorldsScreen() {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {worlds, loading, error, fetchWorlds} = useWorldStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<'popularity' | 'heat' | 'favorites'>('popularity');
  const navigation = useNavigation<WorldsScreenNavigationProp>();

  useEffect(() => {
    fetchWorlds({sort: sortBy, n: 50, offset: 0});
  }, [sortBy, fetchWorlds]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchWorlds({sort: sortBy, n: 50, offset: 0});
    } finally {
      setRefreshing(false);
    }
  }, [fetchWorlds, sortBy]);

  const filteredWorlds = worlds.filter(world =>
    world.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const isValidUrl = (url?: string) => {
    if (!url) return false;
    if (!url.startsWith('http://') && !url.startsWith('https://')) return false;
    if (url.includes('placeholder')) return false;
    return true;
  };

  const getImageSource = (url?: string): Source => {
    const cookieHeader = cookieManager.getCookieHeader();
    return {
      uri: url || '',
      headers: cookieHeader
        ? {Cookie: cookieHeader, 'User-Agent': 'VRCrn/1.0.0'}
        : {'User-Agent': 'VRCrn/1.0.0'},
      priority: FastImage.priority.normal,
      cache: FastImage.cacheControl.immutable,
    };
  };

  const renderWorldItem = ({item}: {item: World}) => {
    const imageUrl = item.thumbnailImageUrl || item.imageUrl;
    const hasImage = isValidUrl(imageUrl);

    return (
      <Card
        style={[styles.worldCard, {backgroundColor: theme.colors.surface}]}
        onPress={() => navigation.navigate('WorldDetail', {worldId: item.id})}>
        <View style={[styles.worldImageWrapper, {backgroundColor: theme.colors.surfaceVariant}]}>
          {hasImage ? (
            <FastImage
              style={styles.worldImage}
              source={getImageSource(imageUrl)}
              resizeMode={FastImage.resizeMode.cover}
            />
          ) : (
            <View style={[styles.worldImage, styles.imagePlaceholder, {backgroundColor: theme.colors.surfaceVariant}]} />
          )}
        </View>
        <Card.Content style={styles.worldContent}>
          <Text
            variant="titleMedium"
            style={[styles.worldName, {color: theme.colors.text.primary}]}
            numberOfLines={1}
            ellipsizeMode="tail">
            {item.name}
          </Text>
          <Text
            variant="bodySmall"
            style={[styles.worldAuthor, {color: theme.colors.text.secondary}]}
            numberOfLines={1}
            ellipsizeMode="tail">
            by {item.authorName}
          </Text>
          <View style={styles.worldStats}>
            <View style={styles.statItem}>
              <Icon name="account-multiple" size={16} color={theme.colors.text.secondary} />
              <Text style={[styles.statText, {color: theme.colors.text.secondary}]}>{item.capacity}</Text>
            </View>
            <View style={styles.statItem}>
              <Icon name="heart" size={16} color={theme.colors.error} />
              <Text style={[styles.statText, {color: theme.colors.text.secondary}]}>{item.favorites}</Text>
            </View>
            <View style={styles.statItem}>
              <Icon name="eye" size={16} color={theme.colors.text.secondary} />
              <Text style={[styles.statText, {color: theme.colors.text.secondary}]}>{item.visits}</Text>
            </View>
          </View>
          <View style={styles.tagsContainer}>
            {item.tags.slice(0, 3).map(tag => (
              <Chip key={tag} style={[styles.tag, {backgroundColor: theme.colors.surfaceVariant}]} textStyle={[styles.tagText, {color: theme.colors.text.primary}]}>
                {tag}
              </Chip>
            ))}
          </View>
        </Card.Content>
      </Card>
    );
  };

  if (loading && !refreshing && worlds.length === 0) {
    return (
      <View style={[styles.centerContainer, {backgroundColor: theme.colors.background}]}>
        <ActivityIndicator size="large" />
        <Text style={[styles.loadingText, {color: theme.colors.text.secondary}]}>{t('worlds.loading')}</Text>
      </View>
    );
  }

  if (error && worlds.length === 0) {
    return (
      <View style={[styles.centerContainer, {backgroundColor: theme.colors.background}]}>
        <Icon name="alert-circle-outline" size={48} color={theme.colors.error} />
        <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
        <Button mode="contained" onPress={() => fetchWorlds()}>
          {t('common.retry')}
        </Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <View style={[styles.header, {backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border}]}>
        <Searchbar
          placeholder={t('worlds.search_placeholder')}
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={[styles.searchBar, {backgroundColor: theme.colors.background}]}
        />
        <SegmentedButtons
          value={sortBy}
          onValueChange={setSortBy}
          buttons={[
            {
              value: 'popularity',
              label: t('worlds.sort.popularity'),
              icon: 'trending-up',
            },
            {
              value: 'heat',
              label: t('worlds.sort.heat'),
              icon: 'fire',
            },
            {
              value: 'favorites',
              label: t('worlds.sort.favorites'),
              icon: 'heart',
            },
          ]}
          style={[styles.segmentedButtons, {backgroundColor: theme.colors.surface}]}
        />
      </View>
      <FlashList
        data={filteredWorlds}
        renderItem={renderWorldItem}
        // estimatedItemSize={250}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} tintColor={theme.colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="earth" size={64} color={theme.colors.neutral} />
            <Text style={[styles.emptyText, {color: theme.colors.text.tertiary}]}>
              {searchQuery ? t('worlds.no_match') : t('worlds.empty')}
            </Text>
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
  searchBar: {
    marginBottom: 12,
    elevation: 0,
  },
  segmentedButtons: {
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
  worldCard: {
    marginBottom: 16,
    elevation: 2,
    borderRadius: 12,
  },
  worldImageWrapper: {
    height: 150,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    overflow: 'hidden',
  },
  worldImage: {
    height: '100%',
    width: '100%',
  },
  imagePlaceholder: {
  },
  worldContent: {
    padding: 12,
  },
  worldName: {
    fontWeight: 'bold',
    marginBottom: 4,
    includeFontPadding: false,
    lineHeight: 22,
    paddingVertical: 2,
  },
  worldAuthor: {
    marginBottom: 8,
    includeFontPadding: false,
    lineHeight: 18,
    paddingVertical: 2,
  },
  worldStats: {
    flexDirection: 'row',
    marginBottom: 8,
    gap: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    includeFontPadding: false,
    lineHeight: 18,
    textAlignVertical: 'center',
    paddingVertical: 1,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    // 让 Chip 自适应高度，避免固定高度导致文字被裁剪
    minHeight: 28,
    paddingVertical: 2,
  },
  tagText: {
    // 文本排版策略：针对 Android 字体内边距造成的上下裁剪，设置 includeFontPadding 与行高以获得一致显示
    fontSize: 13,
    includeFontPadding: false,
    lineHeight: 20,
    textAlignVertical: 'center',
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
