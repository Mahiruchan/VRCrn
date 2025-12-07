import React, {useEffect} from 'react';
import {useTranslation} from 'react-i18next';

import {ScrollView, StyleSheet, View} from 'react-native';
import FastImage from 'react-native-fast-image';
import {ActivityIndicator, Button, Card, Chip, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {useAppTheme} from '@/hooks/useAppTheme';
import {useWorldStore} from '@/store/world';
import type {WorldDetailScreenRouteProp} from '@/types/navigation';

export default function WorldDetailScreen({route}: {route: WorldDetailScreenRouteProp}) {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {worldId} = route.params || {};
  const {currentWorld, loading, error, fetchWorldById, clearError} =
    useWorldStore();

  useEffect(() => {
    if (worldId) {
      fetchWorldById(worldId);
    }
  }, [worldId, fetchWorldById]);

  if (loading && !currentWorld) {
    return (
      <View style={[styles.centerContainer, {backgroundColor: theme.colors.background}]}>
        <ActivityIndicator size="large" />
        <Text style={[styles.loadingText, {color: theme.colors.text.secondary}]}>{t('world_detail.loading')}</Text>
      </View>
    );
  }

  if (error && !currentWorld) {
    return (
      <View style={[styles.centerContainer, {backgroundColor: theme.colors.background}]}>
        <Icon name="alert-circle-outline" size={48} color={theme.colors.error} />
        <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
        <Button mode="contained" onPress={() => fetchWorldById(worldId)}>
          {t('common.retry')}
        </Button>
        <Button onPress={() => clearError()}>{t('world_detail.clear_error')}</Button>
      </View>
    );
  }

  const world = currentWorld;
  if (!world) {
    return (
      <View style={[styles.centerContainer, {backgroundColor: theme.colors.background}]}>
        <Icon name="earth" size={48} color={theme.colors.neutral} />
        <Text style={[styles.errorText, {color: theme.colors.text.secondary}]}>{t('world_detail.not_found')}</Text>
      </View>
    );
  }

  const imageUrl = world.thumbnailImageUrl || world.imageUrl;

  return (
    <ScrollView style={[styles.container, {backgroundColor: theme.colors.background}]} contentContainerStyle={styles.content}>
      <Card style={[styles.card, {backgroundColor: theme.colors.surface}]}>
        <View style={[styles.imageWrapper, {backgroundColor: theme.colors.surfaceVariant}]}>
          {imageUrl ? (
            <FastImage
              style={styles.image}
              source={{uri: imageUrl}}
              resizeMode={FastImage.resizeMode.cover}
            />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder, {backgroundColor: theme.colors.surfaceVariant}]} />
          )}
        </View>
        <Card.Content>
          <Text
            variant="titleLarge"
            style={[styles.title, {color: theme.colors.text.primary}]}
            numberOfLines={2}
            ellipsizeMode="tail">
            {world.name}
          </Text>
          <Text
            variant="bodySmall"
            style={[styles.author, {color: theme.colors.text.secondary}]}
            numberOfLines={1}
            ellipsizeMode="tail">
            by {world.authorName}
          </Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Icon name="account-multiple" size={16} color={theme.colors.text.secondary} />
              <Text style={[styles.statText, {color: theme.colors.text.secondary}]}>{world.capacity}</Text>
            </View>
            <View style={styles.statItem}>
              <Icon name="heart" size={16} color={theme.colors.error} />
              <Text style={[styles.statText, {color: theme.colors.text.secondary}]}>{world.favorites}</Text>
            </View>
            <View style={styles.statItem}>
              <Icon name="eye" size={16} color={theme.colors.text.secondary} />
              <Text style={[styles.statText, {color: theme.colors.text.secondary}]}>{world.visits}</Text>
            </View>
          </View>
          <View style={styles.tagsContainer}>
            {world.tags.slice(0, 6).map(tag => (
              <Chip key={tag} style={[styles.tag, {backgroundColor: theme.colors.surfaceVariant}]} textStyle={[styles.tagText, {color: theme.colors.text.primary}]}>
                {tag}
              </Chip>
            ))}
          </View>
          {world.description ? (
            <Text style={[styles.description, {color: theme.colors.text.primary}]}>{world.description}</Text>
          ) : null}
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
  card: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  imageWrapper: {
    height: 200,
  },
  image: {
    height: '100%',
    width: '100%',
  },
  imagePlaceholder: {
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 4,
    includeFontPadding: false,
    lineHeight: 26,
    paddingVertical: 2,
  },
  author: {
    marginBottom: 8,
    includeFontPadding: false,
    lineHeight: 18,
    paddingVertical: 2,
  },
  statsRow: {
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
    marginBottom: 8,
  },
  tag: {
    minHeight: 28,
    paddingVertical: 2,
  },
  tagText: {
    fontSize: 13,
    includeFontPadding: false,
    lineHeight: 20,
    textAlignVertical: 'center',
  },
  description: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
  },
});
