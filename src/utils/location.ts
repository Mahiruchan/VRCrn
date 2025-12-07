/**
 * VRChat Location 解析工具
 * 
 * 统一处理 VRChat 位置字符串的解析
 */

import i18n from '@/i18n';
import {LocationType, type ParsedLocation} from '@/types/friend';

/**
 * 解析 VRChat 位置字符串
 * 
 * 格式：wrld_xxx:instanceId~type(userId)~region(nonce)
 * 
 * @param location - 位置字符串
 * @returns 解析后的位置信息，无效时返回 null
 * 
 * @example
 * ```ts
 * const parsed = parseVRChatLocation('wrld_xxx:12345~private(usr_yyy)~us~nonce(abc123)');
 * // {
 * //   worldId: 'wrld_xxx',
 * //   instanceId: '12345',
 * //   instanceType: LocationType.PRIVATE,
 * //   region: 'us',
 * //   nonce: 'abc123',
 * //   ownerId: 'usr_yyy'
 * // }
 * ```
 */
export function parseVRChatLocation(location?: string): ParsedLocation | null {
  if (!location) return null;
  
  // 特殊状态
  if (location === 'offline' || location === 'private') {
    return null;
  }
  
  try {
    const parts = location.split(':');
    if (parts.length < 2) return null;
    
    const worldId = parts[0];
    const instancePart = parts[1];
    
    // 解析实例类型和ID
    const instanceMatch = instancePart.match(/^([^~]+)~?([^(]*)/);
    if (!instanceMatch) return null;
    
    const instanceId = instanceMatch[1];
    const typeString = instanceMatch[2] || 'public';
    
    // 解析实例类型
    let instanceType: LocationType = LocationType.PUBLIC;
    let ownerId: string | undefined;
    
    if (typeString.includes('private')) {
      instanceType = LocationType.PRIVATE;
      const ownerMatch = typeString.match(/\(([^)]+)\)/);
      ownerId = ownerMatch ? ownerMatch[1] : undefined;
    } else if (typeString.includes('friends+')) {
      instanceType = LocationType.FRIENDS_PLUS;
    } else if (typeString.includes('friends')) {
      instanceType = LocationType.FRIENDS;
    } else if (typeString.includes('invite+')) {
      instanceType = LocationType.INVITE_PLUS;
    } else if (typeString.includes('invite')) {
      instanceType = LocationType.INVITE;
    }
    
    // 解析region和nonce（如果存在）
    const region = parts[2];
    const nonce = parts[3]?.match(/nonce\(([^)]+)\)/)?.[1];
    
    return {
      worldId,
      instanceId,
      instanceType,
      region,
      nonce,
      ownerId,
    };
  } catch {
    return null;
  }
}

/**
 * 提取位置中的世界ID
 * 
 * @param location - 位置字符串
 * @returns 世界ID，无效时返回 null
 */
export function extractWorldId(location?: string): string | null {
  const parsed = parseVRChatLocation(location);
  return parsed?.worldId ?? null;
}

/**
 * 提取位置中的实例ID
 * 
 * @param location - 位置字符串
 * @returns 实例ID，无效时返回 null
 */
export function extractInstanceId(location?: string): string | null {
  const parsed = parseVRChatLocation(location);
  return parsed?.instanceId ?? null;
}

/**
 * 获取位置类型的优先级（用于排序）
 * 
 * @param location - 位置字符串
 * @returns 优先级数字，越小优先级越高
 */
export function getLocationPriority(location?: string): number {
  const parsed = parseVRChatLocation(location);
  
  if (!parsed) {
    if (location === 'offline') return 3;
    return 4; // unknown
  }
  
  switch (parsed.instanceType) {
    case LocationType.PRIVATE:
      return 2;
    case LocationType.FRIENDS_PLUS:
    case LocationType.FRIENDS:
      return 1;
    case LocationType.PUBLIC:
    case LocationType.INVITE_PLUS:
    case LocationType.INVITE:
      return 1;
    default:
      return 1;
  }
}

/**
 * 判断是否在同一个世界实例
 * 
 * @param location1 - 位置1
 * @param location2 - 位置2
 * @returns 是否在同一实例
 */
export function isSameInstance(location1?: string, location2?: string): boolean {
  if (!location1 || !location2) return false;
  
  const parsed1 = parseVRChatLocation(location1);
  const parsed2 = parseVRChatLocation(location2);
  
  if (!parsed1 || !parsed2) return false;
  
  return (
    parsed1.worldId === parsed2.worldId &&
    parsed1.instanceId === parsed2.instanceId
  );
}

/**
 * 格式化位置为用户友好的字符串
 * 
 * @param location - 位置字符串
 * @returns 格式化后的字符串
 */
export function formatLocation(location?: string): string {
  if (!location) return i18n.t('location.unknown');
  if (location === 'offline') return i18n.t('location.offline');
  if (location === 'private') return i18n.t('location.private');
  
  const parsed = parseVRChatLocation(location);
  if (!parsed) return i18n.t('location.unknown');
  
  const typeNames: Record<LocationType, string> = {
    [LocationType.PUBLIC]: i18n.t('location.public'),
    [LocationType.FRIENDS_PLUS]: i18n.t('location.friends_plus'),
    [LocationType.FRIENDS]: i18n.t('location.friends_only'),
    [LocationType.INVITE_PLUS]: i18n.t('location.invite_plus'),
    [LocationType.INVITE]: i18n.t('location.invite_only'),
    [LocationType.PRIVATE]: i18n.t('location.private'),
    [LocationType.OFFLINE]: i18n.t('location.offline'),
  };
  
  return typeNames[parsed.instanceType] || parsed.instanceType;
}
