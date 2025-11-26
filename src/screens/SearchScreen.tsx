import React, {useCallback, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {StyleSheet, View} from 'react-native';
import {ActivityIndicator, Card, Searchbar, SegmentedButtons, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {FlashList} from '@shopify/flash-list';

import {searchContent} from '@/api/search';
import type {World} from '@/api/world';
import ProfileImage from '@/components/ProfileImage';
import {useAppTheme} from '@/hooks/useAppTheme';
import type {User} from '@/store/user';
import type {SearchScreenNavigationProp} from '@/types/navigation';
import {logger} from '@/utils/logger';

const MODULE = 'SearchScreen';

export default function SearchScreen({navigation}: {navigation: SearchScreenNavigationProp}) {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [worlds, setWorlds] = useState<World[]>([]);

  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setUsers([]);
      setWorlds([]);
      return;
    }

    setLoading(true);
    try {
      const results = await searchContent({search: query, n: 20});
      setUsers(results.users);
      setWorlds(results.worlds);
    } catch (error) {
      logger.error(MODULE, 'Search error', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const renderUserItem = ({item}: {item: User}) => (
    <Card
      style={[styles.resultCard, {backgroundColor: theme.colors.surface}]}
      onPress={() => navigation.navigate('UserProfile', {userId: item.id})}>
      <Card.Content style={styles.resultContent}>
        <ProfileImage
          size={48}
          imageUrl={item.currentAvatarImageUrl}
          thumbnailImageUrl={item.currentAvatarThumbnailImageUrl}
          userIcon={item.userIcon}
          style={styles.avatar}
        />
        <View style={styles.resultInfo}>
          <Text variant="titleMedium" numberOfLines={1}>
            {item.displayName}
          </Text>
          <Text variant="bodySmall" style={[styles.username, {color: theme.colors.text.secondary}]} numberOfLines={1}>
            @{item.username}
          </Text>
          {item.statusDescription && (
            <Text variant="bodySmall" style={[styles.bio, {color: theme.colors.text.disabled}]} numberOfLines={1}>
              {item.statusDescription}
            </Text>
          )}
        </View>
        <Icon name="chevron-right" size={24} color={theme.colors.text.disabled} />
      </Card.Content>
    </Card>
  );

  const renderWorldItem = ({item}: {item: World}) => (
    <Card style={[styles.resultCard, {backgroundColor: theme.colors.surface}]} onPress={() => {}}>
      <Card.Cover
        source={{uri: item.thumbnailImageUrl || item.imageUrl}}
        style={styles.worldImage}
      />
      <Card.Content style={styles.worldContent}>
        <Text variant="titleMedium" numberOfLines={1}>
          {item.name}
        </Text>
        <Text variant="bodySmall" style={[styles.author, {color: theme.colors.text.secondary}]} numberOfLines={1}>
          {t('search.by_author', {author: item.authorName})}
        </Text>
        <View style={styles.worldStats}>
          <View style={styles.statItem}>
            <Icon name="account-multiple" size={14} color={theme.colors.text.secondary} />
            <Text style={[styles.statText, {color: theme.colors.text.secondary}]}>{item.capacity}</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="heart" size={14} color={theme.colors.error} />
            <Text style={[styles.statText, {color: theme.colors.text.secondary}]}>{item.favorites}</Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );

  const getFilteredData = (): (User | World)[] => {
    if (searchType === 'users') return users;
    if (searchType === 'worlds') return worlds;
    return [...users, ...worlds];
  };

  const renderItem = ({item}: {item: User | World}) => {
    if ('username' in item) {
      return renderUserItem({item: item as User});
    }
    return renderWorldItem({item: item as World});
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <View style={[styles.header, {backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider}]}>
        <Searchbar
          placeholder={t('search.placeholder')}
          onChangeText={setSearchQuery}
          value={searchQuery}
          onSubmitEditing={() => handleSearch(searchQuery)}
          style={[styles.searchBar, {backgroundColor: theme.colors.surfaceVariant}]}
        />
        <SegmentedButtons
          value={searchType}
          onValueChange={setSearchType}
          buttons={[
            {value: 'all', label: t('search.all')},
            {value: 'users', label: t('search.users')},
            {value: 'worlds', label: t('search.worlds')},
          ]}
          style={[styles.segmentedButtons, {backgroundColor: theme.colors.surface}]}
        />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" />
          <Text style={[styles.loadingText, {color: theme.colors.text.secondary}]}>{t('search.searching')}</Text>
        </View>
      ) : (
        <FlashList
          data={getFilteredData()}
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon
                name={searchQuery ? 'search-off' : 'search'}
                size={64}
                color={theme.colors.neutral}
              />
              <Text style={[styles.emptyText, {color: theme.colors.text.secondary}]}>
                {searchQuery ? t('search.no_results') : t('search.start_searching')}
              </Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
        />
      )}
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
  listContent: {
    padding: 16,
  },
  resultCard: {
    marginBottom: 12,
    elevation: 2,
  },
  resultContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  avatar: {
    marginRight: 12,
  },
  resultInfo: {
    flex: 1,
  },
  username: {
    marginTop: 2,
  },
  bio: {
    marginTop: 4,
  },
  worldImage: {
    height: 120,
  },
  worldContent: {
    padding: 12,
  },
  author: {
    marginTop: 2,
    marginBottom: 6,
  },
  worldStats: {
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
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
