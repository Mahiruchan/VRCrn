/**
 * OSC (Open Sound Control) 工具类
 * 
 * 提供OSC消息的构建和发送功能
 */

import dgram from 'react-native-udp';

import {Buffer} from 'buffer';

import {OSC_CONFIG} from '@/constants/network';
import i18n from '@/i18n';

import {logger} from './logger';

const MODULE = 'OSCUtils';

// 定义最小 UDP Socket 类型，避免依赖 react-native-udp 的类型声明
type UdpSocket = {
  bind: (port: number, address: string, cb: (error?: Error) => void) => void;
  send: (
    buf: Buffer,
    offset?: number,
    length?: number,
    port?: number,
    address?: string,
    cb?: (error?: Error) => void,
  ) => void;
  close: () => void;
};

// 确保全局Buffer可用
const g = globalThis as unknown as { Buffer?: typeof Buffer };
if (!g.Buffer) {
  (globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;
}

/**
 * OSC 参数类型
 */
export type OSCParamType = 's' | 'i' | 'f' | 'b';

/**
 * OSC 参数接口
 */
export interface OSCParam {
  type: OSCParamType;
  value: string | number | boolean;
}

/**
 * OSC 构建器类
 */
export class OSCBuilder {
  /**
   * 将Buffer填充到4字节对齐
   */
  static padTo4(buf: Buffer): Buffer {
    const len = buf.length;
    const padSize = (4 - (len % 4)) % 4;
    return Buffer.concat([buf, Buffer.alloc(padSize)]);
  }

  /**
   * 编码OSC字符串
   */
  static encodeString(str: string): Buffer {
    const strBuf = Buffer.from(str + '\0', 'utf-8');
    return OSCBuilder.padTo4(strBuf);
  }

  /**
   * 编码32位整数
   */
  static encodeInt32(n: number): Buffer {
    const buf = Buffer.alloc(4);
    buf.writeInt32BE(n, 0);
    return buf;
  }

  /**
   * 编码32位浮点数
   */
  static encodeFloat32(n: number): Buffer {
    const buf = Buffer.alloc(4);
    buf.writeFloatBE(n, 0);
    return buf;
  }

  /**
   * 构建OSC消息
   * 
   * @param address - OSC地址（如 /avatar/parameters/example）
   * @param params - 参数列表
   * @returns OSC消息Buffer
   */
  static buildMessage(address: string, params: OSCParam[]): Buffer {
    const addressBuf = OSCBuilder.encodeString(address);
    
    // 构建类型标签字符串
    let typetag = ',';
    for (const p of params) {
      if (p.type === 'b') {
        typetag += p.value ? 'T' : 'F';
      } else {
        typetag += p.type;
      }
    }
    const typetagBuf = OSCBuilder.encodeString(typetag);
    
    // 构建参数数据
    const dataBufs: Buffer[] = [];
    for (const p of params) {
      if (p.type === 's') {
        dataBufs.push(OSCBuilder.encodeString(String(p.value)));
      } else if (p.type === 'i') {
        dataBufs.push(OSCBuilder.encodeInt32(Number(p.value)));
      } else if (p.type === 'f') {
        dataBufs.push(OSCBuilder.encodeFloat32(Number(p.value)));
      }
      // bool类型通过typetag表达，不需要数据字节
    }
    
    return Buffer.concat([addressBuf, typetagBuf, ...dataBufs]);
  }

  /**
   * 构建 /chatbox/input 消息
   * 
   * @param text - 聊天文本
   * @param sendNow - 是否立即发送
   * @param playNotify - 是否播放通知音
   * @returns OSC消息Buffer
   */
  static buildChatboxInput(
    text: string,
    sendNow: boolean,
    playNotify: boolean,
  ): Buffer {
    return OSCBuilder.buildMessage('/chatbox/input', [
      {type: 's', value: text},
      {type: 'b', value: sendNow},
      {type: 'b', value: playNotify},
    ]);
  }
}

/**
 * OSC 发送服务
 */
export class OSCService {
  private socket: UdpSocket | null = null;
  private ip: string;
  private port: number;

  constructor(ip: string = OSC_CONFIG.DEFAULT_TARGET_IP, port: number = OSC_CONFIG.DEFAULT_PORT) {
    this.ip = ip;
    this.port = port;
  }

  /**
   * 初始化Socket
   */
  private async initSocket(): Promise<void> {
    if (this.socket) {
      return;
    }

    return new Promise((resolve, reject) => {
      try {
        const sock = dgram.createSocket({type: 'udp4', reusePort: true}) as unknown as UdpSocket;
        this.socket = sock;
        sock.bind(0, OSC_CONFIG.DEFAULT_BIND_HOST, (bindErr?: Error) => {
          if (bindErr) {
            logger.error(MODULE, 'Socket bind error', bindErr);
            reject(bindErr);
          } else {
            logger.info(MODULE, 'OSC socket bound successfully');
            resolve();
          }
        });
      } catch (error) {
        logger.error(MODULE, 'Socket creation error', error);
        reject(error);
      }
    });
  }

  /**
   * 发送OSC消息
   * 
   * @param message - OSC消息Buffer
   */
  async send(message: Buffer): Promise<void> {
    await this.initSocket();

    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not initialized'));
        return;
      }

      // 解析IP和端口
      const [hostPart, portPart] = this.ip.split(':');
      const targetHost = hostPart || OSC_CONFIG.DEFAULT_TARGET_IP;
      const targetPort = portPart ? parseInt(portPart, 10) : this.port;

      this.socket.send(
        message,
        0,
        message.length,
        targetPort,
        targetHost,
        (err?: Error) => {
          if (err) {
            logger.error(MODULE, 'Send error', {error: err, target: `${targetHost}:${targetPort}`});
            reject(err);
          } else {
            logger.debug(MODULE, 'Message sent', {
              target: `${targetHost}:${targetPort}`,
              size: message.length,
            });
            resolve();
          }
        },
      );
    });
  }

  /**
   * 发送OSC消息（使用address和params）
   * 
   * @param address - OSC地址
   * @param params - 参数列表
   */
  async sendMessage(address: string, params: OSCParam[]): Promise<void> {
    const message = OSCBuilder.buildMessage(address, params);
    await this.send(message);
  }

  /**
   * 发送Chatbox消息
   * 
   * @param text - 聊天文本
   * @param sendNow - 是否立即发送
   * @param playNotify - 是否播放通知音
   */
  async sendChatbox(
    text: string,
    sendNow: boolean = true,
    playNotify: boolean = true,
  ): Promise<void> {
    const message = OSCBuilder.buildChatboxInput(text, sendNow, playNotify);
    await this.send(message);
  }

  /**
   * 更新目标地址
   */
  setTarget(ip: string, port?: number): void {
    this.ip = ip;
    if (port !== undefined) {
      this.port = port;
    }
    logger.info(MODULE, 'Target updated', {ip: this.ip, port: this.port});
  }

  /**
   * 关闭Socket
   */
  close(): void {
    if (this.socket) {
      try {
        this.socket.close();
        this.socket = null;
        logger.info(MODULE, 'Socket closed');
      } catch (error) {
        logger.error(MODULE, 'Error closing socket', error);
      }
    }
  }
}

/**
 * 解析参数字符串
 * 
 * 格式：value1,value2,value3
 * 自动检测类型：bool, int, float, string
 * 
 * @param input - 输入字符串
 * @returns 参数数组
 * 
 * @example
 * ```ts
 * parseParams('true,123,3.14,hello')
 * // [{type: 'b', value: true}, {type: 'i', value: 123}, {type: 'f', value: 3.14}, {type: 's', value: 'hello'}]
 * ```
 */
export function parseOSCParams(input: string): OSCParam[] {
  if (!input.trim()) return [];
  
  const tokens = input.split(',').map(t => t.trim());
  const params: OSCParam[] = [];

  for (const raw of tokens) {
    if (raw === 'true' || raw === 'false') {
      params.push({type: 'b', value: raw === 'true'});
    } else if (/^-?\d+$/.test(raw)) {
      params.push({type: 'i', value: parseInt(raw, 10)});
    } else if (/^-?\d+\.\d+$/.test(raw)) {
      params.push({type: 'f', value: parseFloat(raw)});
    } else {
      params.push({type: 's', value: raw});
    }
  }

  return params;
}

/**
 * 格式化参数为显示字符串
 * 
 * @param params - 参数数组
 * @returns 格式化字符串
 */
export function formatOSCParams(params: OSCParam[]): string {
  if (params.length === 0) return i18n.t('osc_control.no_params');
  
  return params
    .map(p => {
      const typeLabel = {s: 'str', i: 'int', f: 'float', b: 'bool'}[p.type];
      return `${p.value} (${typeLabel})`;
    })
    .join(', ');
}
