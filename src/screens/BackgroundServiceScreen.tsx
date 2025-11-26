import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {Alert, Platform, ScrollView, View} from 'react-native';
import {
  Button,
  Card,
  Chip,
  List,
  Paragraph,
  Switch,
  Title,
} from 'react-native-paper';

import {backgroundService} from '@/services/backgroundService';
import {websocketService} from '@/services/websocket';
import {useAppTheme} from '@/hooks/useAppTheme';
import {useAuthStore} from '@/store/auth';

const BackgroundServiceScreen = () => {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const [serviceInfo, setServiceInfo] = useState({
    isRunning: false,
    websocketConnected: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const {authToken} = useAuthStore();

  const updateServiceInfo = () => {
    const info = backgroundService.getServiceInfo();
    const wsInfo = websocketService.getConnectionInfo();

    setServiceInfo({
      isRunning: info.isRunning,
      websocketConnected: wsInfo.isConnected,
    });
  };

  useEffect(() => {
    updateServiceInfo();

    const interval = setInterval(updateServiceInfo, 2000);

    return () => clearInterval(interval);
  }, []);

  const handleToggleService = async () => {
    if (!authToken) {
      Alert.alert(t('common.error'), t('background_service.login_required'));
      return;
    }

    if (Platform.OS !== 'android') {
      Alert.alert(t('common.info'), t('background_service.android_only'));
      return;
    }

    setIsLoading(true);

    try {
      if (serviceInfo.isRunning) {
        await backgroundService.stop();
        Alert.alert(t('common.success'), t('background_service.service_stopped'));
      } else {
        await backgroundService.start({
          taskTitle: t('background_service.task_title'),
          taskDesc: t('background_service.task_description'),
        });
        Alert.alert(t('common.success'), t('background_service.service_started'));
      }

      setTimeout(updateServiceInfo, 1000);
    } catch (error) {
      console.error('Toggle service error:', error);
      Alert.alert(t('common.error'), t('background_service.operation_failed', {error: error instanceof Error ? error.message : String(error)}));
    } finally {
      setIsLoading(false);
    }
  };

  const handleForceReconnect = async () => {
    if (!authToken) {
      Alert.alert(t('common.error'), t('background_service.login_required_function'));
      return;
    }

    setIsLoading(true);

    try {
      await websocketService.forceReconnect();
      Alert.alert(t('common.success'), t('background_service.websocket_reconnected'));
      setTimeout(updateServiceInfo, 1000);
    } catch (error) {
      console.error('Force reconnect error:', error);
      Alert.alert(t('common.error'), t('background_service.reconnect_failed', {error: error instanceof Error ? error.message : String(error)}));
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: boolean) => {
    return status ? theme.colors.success : theme.colors.error;
  };

  const getStatusText = (status: boolean) => {
    return status ? t('background_service.running') : t('background_service.stopped');
  };

  return (
    <ScrollView style={{flex: 1, padding: 16, backgroundColor: theme.colors.background}}>
      <Card style={{marginBottom: 16}}>
        <Card.Content>
          <Title>{t('background_service.service_status')}</Title>
          <Paragraph style={{marginBottom: 16}}>
            {t('background_service.description')}
          </Paragraph>

          <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 8}}>
            <Paragraph style={{flex: 1}}>{t('background_service.enable_service')}</Paragraph>
            <Switch
              value={serviceInfo.isRunning}
              onValueChange={handleToggleService}
              disabled={isLoading || !authToken || Platform.OS !== 'android'}
            />
          </View>

          {Platform.OS !== 'android' && (
            <Paragraph style={{color: theme.colors.warning, fontSize: 12}}>
              {t('background_service.android_only_note')}
            </Paragraph>
          )}

          {!authToken && (
            <Paragraph style={{color: theme.colors.error, fontSize: 12}}>
              {t('background_service.login_required_note')}
            </Paragraph>
          )}
        </Card.Content>
      </Card>

      <Card style={{marginBottom: 16}}>
        <Card.Content>
          <Title>{t('background_service.connection_status')}</Title>

          <List.Item
            title={t('background_service.background_service')}
            description={getStatusText(serviceInfo.isRunning)}
            left={(props) => (
              <Chip
                {...props}
                style={{backgroundColor: getStatusColor(serviceInfo.isRunning)}}
                textStyle={{color: theme.colors.surface}}
              >
                {serviceInfo.isRunning ? '●' : '○'}
              </Chip>
            )}
          />

          <List.Item
            title={t('background_service.websocket_connection')}
            description={getStatusText(serviceInfo.websocketConnected)}
            left={(props) => (
              <Chip
                {...props}
                style={{backgroundColor: getStatusColor(serviceInfo.websocketConnected)}}
                textStyle={{color: theme.colors.surface}}
              >
                {serviceInfo.websocketConnected ? '●' : '○'}
              </Chip>
            )}
          />

        </Card.Content>
      </Card>

      <Card style={{marginBottom: 16}}>
        <Card.Content>
          <Title>{t('background_service.actions')}</Title>

          <Button
            mode="outlined"
            onPress={handleForceReconnect}
            disabled={isLoading || !authToken}
            style={{marginBottom: 8}}
          >
            {t('background_service.force_reconnect')}
          </Button>

          <Button
            mode="outlined"
            onPress={updateServiceInfo}
            disabled={isLoading}
          >
            {t('background_service.refresh_status')}
          </Button>
        </Card.Content>
      </Card>

      <Card>
        <Card.Content>
          <Title>{t('background_service.usage_instructions')}</Title>
          <Paragraph style={{marginBottom: 8}}>
            {t('background_service.instruction_1')}
          </Paragraph>
          <Paragraph style={{marginBottom: 8}}>
            {t('background_service.instruction_2')}
          </Paragraph>
          <Paragraph style={{marginBottom: 8}}>
            {t('background_service.instruction_3')}
          </Paragraph>
          <Paragraph>
            {t('background_service.instruction_4')}
          </Paragraph>
        </Card.Content>
      </Card>
    </ScrollView>
  );
};

export default BackgroundServiceScreen;
