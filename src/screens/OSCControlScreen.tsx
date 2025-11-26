import React, {useMemo, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';

import {Animated, Easing, Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {Button, Card, Dialog, Divider, FAB, IconButton, Portal, Text, TextInput} from 'react-native-paper';
import dgram from 'react-native-udp';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {Buffer} from 'buffer';

import {storage} from '@/services/api';
import {OSCBuilder, type OSCParam} from '@/utils/osc';
import {useAppTheme} from '@/hooks/useAppTheme';

const g = globalThis as unknown as {Buffer?: typeof Buffer};
if (!g.Buffer) {
  g.Buffer = Buffer;
}


interface OSCCommand {
  id: string;
  address: string;
  params: OSCParam[];
}

function parseParams(input: string): OSCParam[] {
  // 支持：s:"Hello World" i:123 f:0.5 b:true 以空格或逗号分隔
  const tokens = input.trim();
  if (!tokens) return [];
  const result: OSCParam[] = [];
  const re = /(s|i|f|b):(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tokens)) !== null) {
    const type = m[1] as OSCParam['type'];
    const raw = m[2] ?? m[3] ?? m[4] ?? '';
    let value: string | number | boolean = raw;
    if (type === 'i') value = parseInt(raw, 10);
    else if (type === 'f') value = parseFloat(raw);
    else if (type === 'b') value = /^true$/i.test(raw);
    result.push({type, value});
  }
  return result;
}

export default function OSCControlScreen() {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const initialIp = storage.getString('osc.ip') || '';
  const [ip, setIp] = useState(initialIp);
  const [port, setPort] = useState(storage.getString('osc.port') || '9000');
  const [showAddr, setShowAddr] = useState(!initialIp);

  const raw = storage.getString('osc.control.commands');
  const defaultCommands: OSCCommand[] = [
    {
      id: 'typing_on',
      address: '/chatbox/typing',
      params: [{type: 'b', value: true}],
    },
  ];
  const initialCommands: OSCCommand[] = useMemo(() => {
    try {
      const arr = raw ? JSON.parse(raw) : defaultCommands;
      if (Array.isArray(arr)) return arr as OSCCommand[];
      return defaultCommands;
    } catch {
      return defaultCommands;
    }
  }, [raw]);

  const [commands, setCommands] = useState<OSCCommand[]>(initialCommands);
  const [addrInput, setAddrInput] = useState('');
  const [paramsInput, setParamsInput] = useState('');
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const expandAnim = useRef(new Animated.Value(0)).current;
  const [toDelete, setToDelete] = useState<string | null>(null);
  // 新增：长按动作与编辑对话框状态
  const [actionId, setActionId] = useState<string | null>(null);
  const actionAnim = useRef(new Animated.Value(0)).current;
  const [editingCmd, setEditingCmd] = useState<OSCCommand | null>(null);
  const [editAddr, setEditAddr] = useState('');
  const [editParams, setEditParams] = useState('');

  const showActionsFor = (id: string) => {
    if (actionId === id) return;
    setActionId(id);
    actionAnim.setValue(0);
    Animated.timing(actionAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      useNativeDriver: true,
    }).start();
  };
  const hideActions = () => {
    Animated.timing(actionAnim, {
      toValue: 0,
      duration: 180,
      easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      useNativeDriver: true,
    }).start(({finished}) => {
      if (finished) setActionId(null);
    });
  };

  const toggleAdd = () => {
    if (!showAdd) {
      setShowAdd(true);
      expandAnim.setValue(0);
      Animated.timing(expandAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(expandAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      }).start(({finished}) => {
        if (finished) setShowAdd(false);
      });
    }
  };

  const persist = (list: OSCCommand[]) => {
    try {
      storage.set('osc.control.commands', JSON.stringify(list));
    } catch {}
  };

  const addCommand = () => {
    const address = addrInput.trim();
    if (!address || address[0] !== '/') {
      setError(t('osc_control.address_must_start_slash'));
      return;
    }
    const params = parseParams(paramsInput);
    const cmd: OSCCommand = {id: String(Date.now()), address, params};
    const list = [cmd, ...commands];
    setCommands(list);
    persist(list);
    setAddrInput('');
    setParamsInput('');
    setError('');
  };

  const removeCommand = (id: string) => {
    const list = commands.filter(c => c.id !== id);
    setCommands(list);
    persist(list);
  };

  const startEditCommand = (cmd: OSCCommand) => {
    setEditingCmd(cmd);
    setEditAddr(cmd.address);
    const paramStr = cmd.params
      .map(
        p =>
          `${p.type}:${p.type === 's' ? `"${String(p.value)}"` : String(p.value)}`,
      )
      .join(' ');
    setEditParams(paramStr);
    hideActions();
  };
  const saveEditCommand = () => {
    if (!editingCmd) return;
    const address = editAddr.trim();
    if (!address || address[0] !== '/') {
      setError(t('osc_control.address_must_start_slash'));
      return;
    }
    const params = parseParams(editParams);
    const updated = commands.map(c =>
      c.id === editingCmd.id ? {...c, address, params} : c,
    );
    setCommands(updated);
    persist(updated);
    setEditingCmd(null);
    setError('');
  };

  const sendCommand = (cmd: OSCCommand) => {
    let ipStr = ip.trim();
    let portStr = port.trim();
    const ipv4WithPort = /^\d{1,3}(?:\.\d{1,3}){3}:\d+$/;
    if (ipv4WithPort.test(ipStr)) {
      const [hostPart, portPart] = ipStr.split(':');
      ipStr = hostPart;
      portStr = portPart;
      setIp(ipStr);
      storage.set('osc.ip', ipStr);
      setPort(portStr);
      storage.set('osc.port', portStr);
    }
    if (!ipStr) {
      setShowAddr(true);
      setError(t('osc_control.ip_required'));
      return;
    }
    const portNum = parseInt(portStr, 10);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      setShowAddr(true);
      setError(t('osc_control.invalid_port'));
      return;
    }

    const msg = OSCBuilder.buildMessage(cmd.address, cmd.params);
    const socket = dgram.createSocket({type: 'udp4'});
    socket.bind(0, '0.0.0.0', (bindErr: Error | null) => {
      if (bindErr) {
        setError(t('osc_control.bind_failed', {error: String(bindErr?.message || bindErr)}));
        try {
          socket.close();
        } catch {}
        return;
      }
      socket.send(msg, 0, msg.length, portNum, ipStr, (_err?: Error) => {
        try {
          socket.close();
        } catch {}

      });
    });
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card style={styles.card}>
          <Card.Title
            title={t('osc_control.title')}
            left={LeftRemote}
          />
          <Card.Content>
            <Text style={[styles.desc, {color: theme.colors.text.secondary}]}>
              {t('osc_control.description')}
            </Text>
            <View style={styles.row}>
              <Text style={{color: theme.colors.text.secondary}}>
                {t('osc_control.current_target', {target: ip ? `${ip}:${port}` : t('osc_control.not_set')})}
              </Text>
              <Button
                compact
                mode="text"
                onPress={() => setShowAddr(s => !s)}
                icon={showAddr ? 'chevron-up' : 'chevron-down'}>
                {t('osc_control.address_settings')}
              </Button>
            </View>
            {showAddr && (
              <View style={styles.inputGroup}>
                <TextInput
                  label={t('osc_control.target_ip')}
                  value={ip}
                  onChangeText={v => {
                    setIp(v);
                    storage.set('osc.ip', v);
                  }}
                  mode="outlined"
                  placeholder={t('osc_control.ip_placeholder')}
                />
                <TextInput
                  label={t('osc_control.port')}
                  value={port}
                  onChangeText={v => {
                    setPort(v);
                    storage.set('osc.port', v);
                  }}
                  mode="outlined"
                  keyboardType="numeric"
                  placeholder="9000"
                  style={styles.inputSpaced}
                />
              </View>
            )}
            <Divider style={styles.divider} />
            <Text style={[styles.sectionTitle, {color: theme.colors.text.secondary}]}>{t('osc_control.command_list')}</Text>
            {commands.map(cmd => (
              <Pressable
                key={cmd.id}
                onLongPress={() => showActionsFor(cmd.id)}
                onPress={actionId ? hideActions : undefined}>
                <View style={styles.cmdRow}>
                  <View style={styles.flex1}>
                    <Text variant="titleSmall" style={{color: theme.colors.text.primary}}>{cmd.address}</Text>
                    <Text variant="bodySmall" style={{color: theme.colors.text.secondary}}>
                      {cmd.params
                        .map(
                          p =>
                            `${p.type}:${p.type === 's' ? `"${String(p.value)}"` : String(p.value)}`,
                        )
                        .join(' ') || t('osc_control.no_params')}
                    </Text>
                  </View>
                  {actionId === cmd.id && (
                    <Animated.View style={[styles.actionButtons, {opacity: actionAnim, transform: [
                          {
                            scale: actionAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.96, 1],
                            }),
                          },
                          {
                            translateX: actionAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [8, 0],
                            }),
                          },
                        ]}]}>
                      <IconButton
                        size={20}
                        style={styles.iconButton}
                        icon="pencil"
                        onPress={() => startEditCommand(cmd)}></IconButton>
                      <IconButton
                        size={20}
                        style={styles.iconButton}
                        icon="delete"
                        onPress={() => setToDelete(cmd.id)}></IconButton>
                    </Animated.View>
                  )}
                  <IconButton
                    size={20}
                    style={[styles.sendIconButton, {opacity: actionId === cmd.id ? 0 : 1}]}
                    icon="send"
                    disabled={actionId === cmd.id}
                    onPress={() => sendCommand(cmd)}
                  />
                </View>
              </Pressable>
            ))}
            <View style={styles.fabContainer}>
              <FAB icon={showAdd ? 'close' : 'plus'} onPress={toggleAdd} />
            </View>
            {showAdd && (
              <Animated.View style={[styles.addCommandContainer, {
                  opacity: expandAnim,
                  transform: [
                    {
                      translateY: expandAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [16, 0],
                      }),
                    },
                  ],
                }]}>
                <Text style={[styles.sectionTitle, {color: theme.colors.text.secondary}]}>{t('osc_control.add_command')}</Text>
                <TextInput
                  label={t('osc_control.osc_address')}
                  value={addrInput}
                  onChangeText={setAddrInput}
                  mode="outlined"
                  placeholder={t('osc_control.address_placeholder')}
                />
                <TextInput
                  label={t('osc_control.params')}
                  value={paramsInput}
                  onChangeText={setParamsInput}
                  mode="outlined"
                  placeholder={t('osc_control.params_placeholder')}
                  style={styles.inputSpaced}
                />
                <Button
                  mode="contained"
                  onPress={addCommand}
                  style={styles.inputSpaced}>
                  {t('osc_control.add_command_button')}
                </Button>
              </Animated.View>
            )}
            <Portal>
              {/* 删除确认对话框 */}
              <Dialog visible={!!toDelete} onDismiss={() => setToDelete(null)}>
                <Dialog.Title>{t('osc_control.delete_command')}</Dialog.Title>
                <Dialog.Content>
                  <Text>{t('osc_control.delete_confirm')}</Text>
                </Dialog.Content>
                <Dialog.Actions>
                  <Button onPress={() => setToDelete(null)}>{t('common.cancel')}</Button>
                  <Button
                    onPress={() => {
                      if (toDelete) removeCommand(toDelete);
                      setToDelete(null);
                    }}>
                    {t('common.delete')}
                  </Button>
                </Dialog.Actions>
              </Dialog>
              {/* 编辑指令对话框 */}
              <Dialog
                visible={!!editingCmd}
                onDismiss={() => setEditingCmd(null)}>
                <Dialog.Title>{t('osc_control.edit_command')}</Dialog.Title>
                <Dialog.Content>
                  <TextInput
                    label={t('osc_control.osc_address')}
                    value={editAddr}
                    onChangeText={setEditAddr}
                    mode="outlined"
                  />
                  <TextInput
                    label={t('osc_control.params')}
                    value={editParams}
                    onChangeText={setEditParams}
                    mode="outlined"
                    style={styles.inputSpaced}
                  />
                </Dialog.Content>
                <Dialog.Actions>
                  <Button onPress={() => setEditingCmd(null)}>{t('common.cancel')}</Button>
                  <Button onPress={saveEditCommand}>{t('common.save')}</Button>
                </Dialog.Actions>
              </Dialog>
            </Portal>
            {error ? (
              <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
            ) : null}
          </Card.Content>
        </Card>
        {/* 可根据需要添加底部间距避免内容被覆盖 */}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 128,
  },
  card: {
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  desc: {
    marginBottom: 8,
  },
  inputGroup: {
    marginTop: 8,
  },
  inputSpaced: {
    marginTop: 8,
  },
  divider: {
    marginVertical: 16,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  cmdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    position: 'relative',
  },
  flex1: {
    flex: 1,
  },
  actionButtons: {
    position: 'absolute',
    right: 8,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  iconButton: {
    width: 36,
    height: 36,
    marginHorizontal: 0,
  },
  sendIconButton: {
    width: 36,
    height: 36,
    marginLeft: 8,
    marginHorizontal: 0,
  },
  fabContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  addCommandContainer: {
    marginTop: 8,
  },
  errorText: {
    marginTop: 8,
  },
  bottomSpacer: {
    height: 16,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
});

const LeftRemote = (props: any) => <Icon {...props} name="remote" size={24} />;
