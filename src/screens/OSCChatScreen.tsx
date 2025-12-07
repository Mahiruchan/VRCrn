import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';

import {StyleSheet, View} from 'react-native';
import {Button, Card, Chip, Switch, Text, TextInput} from 'react-native-paper';
import dgram from 'react-native-udp';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {Buffer} from 'buffer';

import {useAppTheme} from '@/hooks/useAppTheme';
import i18n from '@/i18n';
import {storage} from '@/services/api';
import {OSCBuilder} from '@/utils/osc';

// RN 环境下为确保可用，设置全局 Buffer（某些环境没有原生 Buffer）
const g = globalThis as unknown as {Buffer?: typeof Buffer};
if (!g.Buffer) {
  g.Buffer = Buffer;
}

// 获取国际化的默认预设词
const getDefaultPresets = (): string[] => {
  return i18n.t('osc_chat.default_presets', {returnObjects: true}) as string[];
};

 function normalizePresetList(input: unknown): string[] {
   try {
    const defaultPresets = getDefaultPresets();
    const arr: unknown[] = Array.isArray(input) ? (input as unknown[]) : defaultPresets;
     const mapped = arr
      .map(item => {
        if (typeof item === 'string') return item;
        if (
          item &&
          typeof item === 'object' &&
          'text' in (item as Record<string, unknown>) &&
          typeof (item as {text?: unknown}).text === 'string'
        ) {
          return (item as {text: string}).text; // 输入归一化：支持对象格式 {id, text}，统一为字符串以保证渲染与存储一致
        }
        return String(item ?? '').trim();
      })
       .filter((s: string) => !!s);
     // 去重
     const uniq = Array.from(new Set(mapped));
     return uniq.length ? uniq : defaultPresets;
   } catch {
     return getDefaultPresets();
   }
 }

export default function OSCChatScreen() {
  const {t} = useTranslation();
  const {theme} = useAppTheme();
  const [text, setText] = useState('');
  const [sendNow, setSendNow] = useState(true);
  const [playNotify, setPlayNotify] = useState(true);
  // 读取初始 IP/端口，用于控制"地址与端口设置"的折叠状态
  const initialIp = storage.getString('osc.ip') || '';
  const [ip, setIp] = useState<string>(initialIp);
  const [port, setPort] = useState<string>(
    storage.getString('osc.port') || '9000',
  );
  const [showAddr, setShowAddr] = useState<boolean>(!initialIp);
  const [error, setError] = useState<string>('');
  // 预设词：从 storage 初始化，没有则使用默认（并做归一化）
  const rawPresets = storage.getString('osc.presets');
  const initialPresets: string[] = (() => {
    try {
      const parsed = rawPresets ? JSON.parse(rawPresets) : getDefaultPresets();
      const normalized = normalizePresetList(parsed);
      // 预设持久化策略：将归一化后的列表写回存储，确保渲染与读取流程的数据结构稳定
      storage.set('osc.presets', JSON.stringify(normalized));
      return normalized;
    } catch {
      storage.set('osc.presets', JSON.stringify(getDefaultPresets()));
      return getDefaultPresets();
    }
  })();
  const [presets, setPresets] = useState<string[]>(initialPresets);
  const [newPreset, setNewPreset] = useState('');
  const [showAddPreset, setShowAddPreset] = useState<boolean>(false);

  const persistPresets = (list: string[]) => {
    try {
      const normalized = normalizePresetList(list);
      storage.set('osc.presets', JSON.stringify(normalized));
    } catch {}
  };
  const addPreset = () => {
    const p = newPreset.trim();
    if (!p) return;
    if (presets.includes(p)) {
      setError(t('osc_chat.preset_exists'));
      return;
    }
    const list = [...presets, p];
    setPresets(list);
    persistPresets(list);
    setNewPreset('');
  };
  const removePreset = (p: string) => {
    const list = presets.filter(x => x !== p);
    setPresets(list);
    persistPresets(list);
  };

  const send = () => {
    const msgText = text.trim();
    if (!msgText) {
      setError(t('osc_chat.empty_message'));
      return;
    }
    // 输入解析策略：当用户在 IP 输入框中填入 "IPv4:port"（例如 192.168.2.5:9000）时，拆分为独立 host 与 port 字段并持久化
    let ipStr = ip.trim();
    let portStr = port.trim();
    const ipv4WithPort = /^\d{1,3}(?:\.\d{1,3}){3}:\d+$/;
    if (ipv4WithPort.test(ipStr)) {
      const [hostPart, portPart] = ipStr.split(':');
      ipStr = hostPart;
      portStr = portPart;
      setIp(ipStr);
      setPort(portStr);
      storage.set('osc.ip', ipStr);
      storage.set('osc.port', portStr);
    }

    if (!ipStr) {
      setShowAddr(true);
      setError(t('osc_chat.ip_required'));
      return;
    }
    // 端口严格校验：必须是 1-65535 的整数
    const portNum = parseInt(portStr, 10);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      setShowAddr(true);
      setError(t('osc_chat.invalid_port'));
      return;
    }

    setError('');
    const msg = OSCBuilder.buildMessage('/chatbox/input', [
      {type: 's', value: msgText},
      {type: 'b', value: sendNow},
      {type: 'b', value: playNotify},
    ]);
    const socket = dgram.createSocket({type: 'udp4'})
    // 在 RN UDP 实现中，未绑定的 socket 调用 send 会抛 ERR_SOCKET_BAD_PORT，这里先 bind 再发送
    socket.bind(0, '0.0.0.0', (bindErr: Error | null) => {
       if (bindErr) {
         setError(t('osc_chat.bind_failed', {error: String(bindErr?.message || bindErr)}));
         try {
           socket.close();
         } catch {}
         return;
       }
      socket.send(msg, 0, msg.length, portNum, ipStr, (err?: Error) => {
         try {
           socket.close();
         } catch {}
         if (err) {
           setError(t('osc_chat.send_failed', {error: String(err?.message || err)}));
         } else {
           setText('');
         }
       });
    });
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <Card style={styles.card}>
        <Card.Title
          title={t('osc_chat.title')}
          left={LeftMessageText}
        />
        <Card.Content>
          <Text style={[styles.desc, {color: theme.colors.text.secondary}]}>
            {t('osc_chat.description')}
          </Text>
          <View style={styles.row}>
            <Text style={{color: theme.colors.text.secondary}}>
              {t('osc_chat.current_target', {target: ip ? `${ip}:${port}` : t('osc_chat.not_set')})}
            </Text>
            <Button
              compact
              mode="text"
              onPress={() => setShowAddr(s => !s)}
              icon={showAddr ? 'chevron-up' : 'chevron-down'}>
              {t('osc_chat.address_settings')}
            </Button>
          </View>
          {showAddr && (
            <View style={styles.inputGroup}>
              <TextInput
                label={t('osc_chat.target_ip')}
                value={ip}
                onChangeText={v => {
                  setIp(v);
                  storage.set('osc.ip', v);
                }}
                mode="outlined"
                placeholder={t('osc_chat.ip_placeholder')}
              />
              <TextInput
                label={t('osc_chat.port')}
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

          {/* 预设词区域 */}
          <Text style={[styles.sectionTitle, {color: theme.colors.text.secondary}]}>
            {t('osc_chat.presets_hint')}
          </Text>
          <View style={styles.chipContainer}>
            {presets.map(p => (
              <Chip
                key={p}
                style={[styles.chip, {backgroundColor: theme.colors.surfaceVariant}]}
                onPress={() => setText(String(p))}
                onClose={() => removePreset(String(p))}>
                {String(p)}
              </Chip>
            ))}
          </View>
          <View style={styles.sectionHeader}>
            <Text style={{color: theme.colors.text.secondary}}>{t('osc_chat.preset_management')}</Text>
            <Button
              compact
              mode="text"
              onPress={() => setShowAddPreset(s => !s)}
              icon={showAddPreset ? 'chevron-up' : 'plus'}>
              {showAddPreset ? t('osc_chat.collapse_add') : t('osc_chat.add_preset')}
            </Button>
          </View>
          {showAddPreset && (
            <View style={styles.addPresetRow}>
              <TextInput
                label={t('osc_chat.new_preset')}
                value={newPreset}
                onChangeText={setNewPreset}
                mode="outlined"
                style={styles.addPresetInput}
              />
              <Button
                mode="contained"
                onPress={addPreset}
                style={styles.addPresetButton}>
                {t('common.add')}
              </Button>
            </View>
          )}

          <TextInput
            label={t('osc_chat.chat_content')}
            value={text}
            onChangeText={setText}
            mode="outlined"
            multiline
            style={styles.inputSpaced}
          />
          <View style={styles.row}>
            <Text style={{color: theme.colors.text.primary}}>{t('osc_chat.send_now_hint')}</Text>
            <Switch value={sendNow} onValueChange={setSendNow} />
          </View>
          <View style={styles.row}>
            <Text style={{color: theme.colors.text.primary}}>{t('osc_chat.play_notify_hint')}</Text>
            <Switch value={playNotify} onValueChange={setPlayNotify} />
          </View>
          {error ? (
            <Text style={[styles.errorText, {color: theme.colors.error}]}>{error}</Text>
          ) : null}
          <Button mode="contained" onPress={send} style={styles.sendButton}>
            {t('osc_chat.send_to_vrchat')}
          </Button>
        </Card.Content>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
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
  sectionTitle: {
    marginTop: 16,
    marginBottom: 6,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addPresetRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addPresetInput: {
    flex: 1,
  },
  addPresetButton: {
    marginLeft: 8,
  },
  errorText: {
    marginTop: 8,
  },
  sendButton: {
    marginTop: 16,
  },
});

const LeftMessageText = (props: any) => <Icon {...props} name="message-text" size={24} />;

// removed erroneous websocket-style send block
