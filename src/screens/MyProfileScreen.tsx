import React, {useCallback, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {Linking, ScrollView, StyleSheet, View} from 'react-native';
import {Button, Card, Chip, Divider, IconButton, List, Switch, Text, TextInput} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {updateUser} from '@/api/user';
import ProfileImage, {extractProfileImageProps} from '@/components/ProfileImage';
import {useAppTheme} from '@/hooks/useAppTheme';
import {useAuthStore} from '@/store/auth';
import {useToastStore} from '@/store/toast';
import type {User} from '@/store/user';
import {logger} from '@/utils/logger';

const MODULE = 'MyProfileScreen';

const LeftLinkVariant = (props: any) => <List.Icon {...props} icon="link-variant" />;
const LeftAccount = (props: any) => <List.Icon {...props} icon="account" />;
const RightChevron = (props: any) => <List.Icon {...props} icon="chevron-right" />;
const LeftShield = (props: any) => <Icon {...props} name="shield" size={24} />;
const LeftInformationOutline = (props: any) => <List.Icon {...props} icon="information-outline" />;
const LeftLinkVariantMdi = (props: any) => <List.Icon {...props} icon="link-variant" />;
const LeftText = (props: any) => <List.Icon {...props} icon="text" />;

export default function MyProfileScreen() {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const {user, setUser} = useAuthStore();
  const toast = useToastStore();

  if (!user) {
    return (
      <View style={styles.centerContainer}>
        <Text>{t('profile.no_user_info')}</Text>
      </View>
    );
  }

  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [status, setStatus] = useState(user.status || '');
  const [statusDescription, setStatusDescription] = useState(user.statusDescription || '');
  const [bio, setBio] = useState(user.bio || '');
  const [bioLinks, setBioLinks] = useState<string[]>(user.bioLinks || []);
  const [newLink, setNewLink] = useState('');
  const [allowAvatarCopying, setAllowAvatarCopying] = useState(!!user.allowAvatarCopying);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const renderAllowAvatarCopyingRight = useCallback((_props: any) => (
    <Switch value={allowAvatarCopying} onValueChange={setAllowAvatarCopying} />
  ), [allowAvatarCopying]);

  const statusOptions = useMemo(() => ['active', 'join me', 'ask me', 'busy'], []);

  const getStatusColor = (s?: string) => {
    switch (s) {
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

  const handleAddLink = () => {
    const trimmed = newLink.trim();
    if (!trimmed) return;
    setBioLinks(prev => [...prev, trimmed]);
    setNewLink('');
  };

  const handleRemoveLink = (index: number) => {
    setBioLinks(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!user) return;
    try {
      setSaving(true);
      const payload = {
        displayName,
        status,
        statusDescription,
        bio,
        bioLinks,
        allowAvatarCopying,
      };
      const updated = await updateUser(user.id, payload);
      setUser(updated as User);
      toast.showSuccess(t('profile.save_success'));
      setEditing(false);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : t('profile.save_failed');
      logger.error(MODULE, 'Failed to update profile', error);
      toast.showError(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!user) return;
    setDisplayName(user.displayName || '');
    setStatus(user.status || '');
    setStatusDescription(user.statusDescription || '');
    setBio(user.bio || '');
    setBioLinks(user.bioLinks || []);
    setAllowAvatarCopying(!!user.allowAvatarCopying);
    setEditing(false);
  };

  return (
    <ScrollView style={[styles.container, {backgroundColor: theme.colors.background}]} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Card.Content style={styles.headerContent}>
          <ProfileImage
            size={96}
            {...extractProfileImageProps(user)}
            style={styles.avatar}
            priority="high"
          />
          <View style={styles.headerRight}>
            {editing ? (
              <TextInput
                label={t('profile.display_name')}
                value={displayName}
                onChangeText={setDisplayName}
                mode="outlined"
                style={styles.textInput}
              />
            ) : (
              <Text style={styles.displayNameText}>
                {displayName || user.displayName}
              </Text>
            )}
            <View style={styles.statusRow}>
              <Text style={[styles.statusLabel, {color: theme.colors.text.secondary}]}>{t('profile.current_status')}：</Text>
              <View style={editing ? styles.statusChipsColumn : styles.statusChipsRow}>
                {editing ? (
                  statusOptions.map(opt => (
                    <Chip
                      key={opt}
                      selected={status === opt}
                      onPress={() => setStatus(opt)}
                      style={[
                        styles.statusChip,
                        styles.statusChipBlock,
                        {borderColor: getStatusColor(opt), backgroundColor: theme.colors.surface},
                      ]}
                      textStyle={[styles.statusChipText, {color: getStatusColor(opt)}]}
                      icon={status === opt ? 'radiobox-marked' : 'radiobox-blank'}>
                      {opt}
                    </Chip>
                  ))
                ) : (
                  <Chip
                    style={[
                      styles.statusChip,
                      {borderColor: getStatusColor(status), backgroundColor: theme.colors.surface},
                    ]}
                    textStyle={[styles.statusChipText, {color: getStatusColor(status)}]}
                    disabled>
                    {status || t('common.unknown')}
                  </Chip>
                )}
              </View>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title={t('profile.status_description')} left={LeftText} />
        <Card.Content>
          {editing ? (
            <TextInput
              placeholder={t('profile.status_placeholder')}
              value={statusDescription}
              onChangeText={setStatusDescription}
              mode="outlined"
              multiline
            />
          ) : (
            <Text style={styles.paragraph}>
              {statusDescription || t('profile.not_filled')}
            </Text>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title={t('profile.bio')} left={LeftInformationOutline} />
        <Card.Content>
          {editing ? (
            <TextInput
              placeholder={t('profile.bio_placeholder')}
              value={bio}
              onChangeText={setBio}
              mode="outlined"
              multiline
            />
          ) : (
            <Text style={styles.paragraph}>{bio || t('profile.not_filled')}</Text>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title={t('profile.links')} left={LeftLinkVariantMdi} />
        <Card.Content>
          {editing ? (
            <>
              {bioLinks.map((link, idx) => (
                <View key={`${link}-${idx}`} style={styles.linkRow}>
                  <TextInput
                    value={link}
                    onChangeText={text =>
                      setBioLinks(prev =>
                        prev.map((l, i) => (i === idx ? text : l)),
                      )
                    }
                    mode="outlined"
                    style={styles.flex1}
                  />
                  <IconButton
                    icon="delete"
                    onPress={() => handleRemoveLink(idx)}
                    accessibilityLabel={t('profile.delete_link', {index: idx + 1})}
                  />
                </View>
              ))}
              <View style={styles.linkRow}>
                <TextInput
                  placeholder="https://example.com"
                  value={newLink}
                  onChangeText={setNewLink}
                  mode="outlined"
                  style={styles.flex1}
                />
                <IconButton icon="plus" onPress={handleAddLink} />
              </View>
            </>
          ) : (
            <View>
              {bioLinks.length === 0 ? (
                <Text style={styles.paragraph}>{t('profile.no_links')}</Text>
              ) : (
                bioLinks.map((link, idx) => (
                  <List.Item
                    key={`${link}-${idx}`}
                    title={link}
                    left={LeftLinkVariant}
                    right={RightChevron}
                    onPress={() =>
                      Linking.openURL(link).catch(() =>
                        toast.showError(t('profile.cannot_open_link')),
                      )
                    }
                  />
                ))
              )}
            </View>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title={t('profile.privacy_settings')} left={LeftShield} />
        <Card.Content>
          {editing ? (
            <List.Item
              title={t('profile.allow_avatar_copying')}
              left={LeftAccount}
              right={renderAllowAvatarCopyingRight}
            />
          ) : (
            <List.Item
              title={t('profile.allow_avatar_copying')}
              description={allowAvatarCopying ? t('profile.allowed') : t('profile.not_allowed')}
              left={LeftAccount}
            />
          )}
          <Divider />
        </Card.Content>
      </Card>

      <View style={styles.saveBar}>
        {editing ? (
          <View style={styles.actionRow}>
            <Button
              mode="contained"
              icon="content-save"
              onPress={handleSave}
              style={styles.saveButton}
              loading={saving}
              disabled={saving}>
              {t('common.save')}
            </Button>
            <Button
              mode="outlined"
              onPress={handleCancel}
              style={styles.saveButton}>
              {t('common.cancel')}
            </Button>
          </View>
        ) : (
          <Button
            mode="contained-tonal"
            icon="pencil"
            onPress={() => setEditing(true)}
            style={styles.saveButton}>
            {t('common.edit')}
          </Button>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    marginRight: 16,
  },
  headerRight: {
    flex: 1,
  },
  textInput: {
    marginBottom: 8,
  },
  displayNameText: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  statusLabel: {
    marginRight: 8,
  },
  statusChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  statusChipsColumn: {
    flexDirection: 'column',
    gap: 8,
  },
  statusChip: {
    borderWidth: 1,
    marginRight: 8,
  },
  statusChipText: {
  },
  statusChipBlock: {
    alignSelf: 'flex-start',
    marginRight: 0,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  flex1: {
    flex: 1,
  },
  paragraph: {
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  saveBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  saveButton: {
    height: 48,
    justifyContent: 'center',
  },
});
