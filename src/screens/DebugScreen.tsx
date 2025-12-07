import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  Button,
  Card,
  Chip,
  Divider,
  List,
  Paragraph,
  Surface,
  Text,
  Title,
} from 'react-native-paper';

import {useAppTheme} from '@/hooks/useAppTheme';

import {backgroundService} from '../services/backgroundService';
import {websocketService} from '../services/websocket';
import type {LogEntry} from '../utils/debugLogger';
import {debugLogger} from '../utils/debugLogger';

interface ServiceStatus {
  isRunning: boolean;
  isWebSocketConnected: boolean;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
  lastUpdate: string;
}

export const DebugScreen: React.FC = () => {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const [serviceStatus, setServiceStatus] = useState<ServiceStatus | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedLogs, setExpandedLogs] = useState<{[key: string]: boolean}>({});

  const refreshStatus = async () => {
    setRefreshing(true);
    try {
      const status = backgroundService.getServiceInfo();
      const wsInfo = websocketService.getConnectionInfo();
      setServiceStatus({
        ...status,
        reconnectAttempts: wsInfo.reconnectAttempts,
        maxReconnectAttempts: wsInfo.maxReconnectAttempts,
      });

      const allLogs = debugLogger.getLogs();
      setLogs(allLogs.slice(-50));
    } catch (error) {
      console.error('Failed to refresh status:', error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    refreshStatus();

    const interval = setInterval(refreshStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleStartService = async () => {
    try {
      await backgroundService.start({
        taskTitle: t('debug.service_title'),
        taskDesc: t('debug.service_description'),
      });
      await refreshStatus();
      Alert.alert(t('common.success'), t('debug.service_started'));
    } catch (error) {
      Alert.alert(t('common.error'), t('debug.service_start_failed', {error: String(error)}));
    }
  };

  const handleStopService = async () => {
    try {
      await backgroundService.stop();
      await refreshStatus();
      Alert.alert(t('common.success'), t('debug.service_stopped'));
    } catch (error) {
      Alert.alert(t('common.error'), t('debug.service_stop_failed', {error: String(error)}));
    }
  };

  const handleRestartService = async () => {
    try {
      await backgroundService.restart();
      await refreshStatus();
      Alert.alert(t('common.success'), t('debug.service_restarted'));
    } catch (error) {
      Alert.alert(t('common.error'), t('debug.service_restart_failed', {error: String(error)}));
    }
  };

  const handleForceReconnect = async () => {
    try {
      await websocketService.forceReconnect();
      await refreshStatus();
      Alert.alert(t('common.success'), t('debug.websocket_reconnected'));
    } catch (error) {
      Alert.alert(t('common.error'), t('debug.websocket_reconnect_failed', {error: String(error)}));
    }
  };

  const handleClearLogs = () => {
    Alert.alert(
      t('common.confirm'),
      t('debug.clear_logs_confirm'),
      [
        {text: t('common.cancel'), style: 'cancel'},
        {
          text: t('common.confirm'),
          onPress: () => {
            debugLogger.clearLogs();
            setLogs([]);
          },
        },
      ]
    );
  };

  const handleExportLogs = () => {
    const logString = debugLogger.exportLogs();
    console.log('=== EXPORTED LOGS ===');
    console.log(logString);
    console.log('=== END LOGS ===');
    Alert.alert(t('common.success'), t('debug.logs_exported'));
  };

  const toggleLogExpanded = (logId: string) => {
    setExpandedLogs(prev => ({
      ...prev,
      [logId]: !prev[logId],
    }));
  };

  const getLogLevelColor = (level: LogEntry['level']) => {
    switch (level) {
      case 'error': return theme.colors.error;
      case 'warn': return theme.colors.warning;
      case 'info': return theme.colors.info;
      case 'debug': return theme.colors.neutral;
      default: return theme.colors.onBackground;
    }
  };

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: theme.colors.background}]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refreshStatus} colors={[theme.colors.primary]} tintColor={theme.colors.primary} />
      }
    >
      <Card style={styles.card}>
        <Card.Content>
          <Title>{t('debug.service_status')}</Title>
          {serviceStatus ? (
            <View>
              <View style={styles.statusRow}>
                <Text>{t('debug.service_running')}:</Text>
                <Chip
                  icon={serviceStatus.isRunning ? 'check-circle' : 'close-circle'}
                  style={[
                    styles.statusChip,
                    {backgroundColor: serviceStatus.isRunning ? theme.colors.success : theme.colors.error}
                  ]}
                  textStyle={{color: theme.colors.surface}}
                >
                  {serviceStatus.isRunning ? t('debug.running') : t('debug.stopped')}
                </Chip>
              </View>

              <View style={styles.statusRow}>
                <Text>{t('debug.websocket_connection')}:</Text>
                <Chip
                  icon={serviceStatus.isWebSocketConnected ? 'wifi' : 'wifi-off'}
                  style={[
                    styles.statusChip,
                    {backgroundColor: serviceStatus.isWebSocketConnected ? theme.colors.success : theme.colors.error}
                  ]}
                  textStyle={{color: theme.colors.surface}}
                >
                  {serviceStatus.isWebSocketConnected ? t('debug.connected') : t('debug.disconnected')}
                </Chip>
              </View>

              <View style={styles.statusRow}>
                <Text>{t('debug.reconnect_count')}:</Text>
                <Text>{serviceStatus.reconnectAttempts}/{serviceStatus.maxReconnectAttempts}</Text>
              </View>

              <View style={styles.statusRow}>
                <Text>{t('debug.last_update')}:</Text>
                <Text>{new Date(serviceStatus.lastUpdate).toLocaleString()}</Text>
              </View>
            </View>
          ) : (
            <Paragraph>{t('debug.loading_status')}</Paragraph>
          )}
        </Card.Content>
      </Card>

      {Platform.OS === 'android' && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>{t('debug.service_control')}</Title>
            <View style={styles.buttonRow}>
              <Button
                mode="contained"
                onPress={handleStartService}
                style={styles.button}
                disabled={serviceStatus?.isRunning}
              >
                {t('debug.start_service')}
              </Button>
              <Button
                mode="contained"
                onPress={handleStopService}
                style={styles.button}
                disabled={!serviceStatus?.isRunning}
              >
                {t('debug.stop_service')}
              </Button>
            </View>
            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={handleRestartService}
                style={styles.button}
              >
                {t('debug.restart_service')}
              </Button>
              <Button
                mode="outlined"
                onPress={handleForceReconnect}
                style={styles.button}
              >
                {t('debug.reconnect_websocket')}
              </Button>
            </View>
          </Card.Content>
        </Card>
      )}

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.logHeader}>
            <Title>{t('debug.debug_logs')} ({logs.length})</Title>
            <View style={styles.logActions}>
              <Button mode="text" onPress={handleClearLogs}>
                {t('debug.clear')}
              </Button>
              <Button mode="text" onPress={handleExportLogs}>
                {t('debug.export')}
              </Button>
            </View>
          </View>

          <Divider style={styles.divider} />

          {logs.length > 0 ? (
            logs.reverse().map((log, index) => {
              const logId = `${log.timestamp}-${index}`;
              const isExpanded = expandedLogs[logId];

              return (
                <Surface key={logId} style={[styles.logItem, {backgroundColor: theme.colors.surface}]}>
                  <List.Item
                    title={`[${log.level.toUpperCase()}] [${log.category}]`}
                    description={log.message}
                    left={() => (
                      <View
                        style={[
                          styles.logLevelIndicator,
                          {backgroundColor: getLogLevelColor(log.level)}
                        ]}
                      />
                    )}
                    right={() => (
                      <Text style={[styles.logTime, {color: theme.colors.text.secondary}]}>
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </Text>
                    )}
                    onPress={() => toggleLogExpanded(logId)}
                  />

                  {isExpanded && log.data && (
                    <View style={[styles.logData, {backgroundColor: theme.colors.surfaceVariant}]}>
                      <Text style={[styles.logDataText, {color: theme.colors.onSurface}]}>
                        {JSON.stringify(log.data, null, 2)}
                      </Text>
                    </View>
                  )}
                </Surface>
              );
            })
          ) : (
            <Paragraph>{t('debug.no_logs')}</Paragraph>
          )}
        </Card.Content>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    margin: 16,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  statusChip: {
    minWidth: 80,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 8,
  },
  button: {
    flex: 1,
    marginHorizontal: 4,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logActions: {
    flexDirection: 'row',
  },
  divider: {
    marginVertical: 8,
  },
  logItem: {
    marginVertical: 2,
    elevation: 1,
  },
  logLevelIndicator: {
    width: 4,
    height: '100%',
    marginRight: 8,
  },
  logTime: {
    fontSize: 12,
    alignSelf: 'center',
  },
  logData: {
    padding: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 4,
  },
  logDataText: {
    fontFamily: 'monospace',
    fontSize: 12,
  },
});
