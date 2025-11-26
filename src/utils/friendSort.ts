/**
 * 好友列表智能排序工具
 * 
 * 参考VRCM和VRCX的优秀设计，实现多维度智能排序
 */

import {extractWorldId as extractWorldIdUtil} from '@/utils/location';

export interface Friend {
  id: string;
  displayName: string;
  status: string;
  location?: string;
  lastLogin?: string;
  tags?: string[];
  state?: string;
  statusDescription?: string;
  currentAvatarThumbnailImageUrl?: string;
  userIcon?: string;
  profilePicOverride?: string;
}

/**
 * 获取状态优先级
 * join me > active > ask me > busy > offline
 */
function getStatusPriority(status: string): number {
  const priorities: Record<string, number> = {
    'join me': 4,
    'active': 3,
    'ask me': 2,
    'busy': 1,
    'offline': 0,
  };
  return priorities[status] || 0;
}

/**
 * 获取位置类型优先级
 * 实例中 > 旅行中 > 私人 > 离线
 */
function getLocationTypePriority(location?: string): number {
  if (!location || location === 'offline') return 3;
  if (location === 'private') return 2;
  if (location.includes('traveling')) return 1;
  return 0; // 在实例中
}

/**
 * 提取世界ID（用于相同世界聚集）
 */
function extractWorldId(location?: string): string | null {
  if (!location) return null;
  return extractWorldIdUtil(location);
}

/**
 * 智能排序好友列表
 * 
 * 排序规则（按优先级）：
 * 1. 在线状态（online > offline）
 * 2. 状态优先级（join me > active > ask me > busy）
 * 3. 位置类型（实例中 > 旅行中 > 私人 > 离线）
 * 4. 相同世界聚集（同一世界的好友在一起）
 * 5. 离线按最后登录时间（最近的在前）
 * 6. 最终按名称排序
 * 
 * @param friends 好友列表
 * @returns 排序后的好友列表
 */
export function sortFriendsByPriority<T extends Friend>(friends: T[]): T[] {
  return [...friends].sort((a, b) => {
    // 1. 在线优先
    const aOnline = a.status !== 'offline' ? 1 : 0;
    const bOnline = b.status !== 'offline' ? 1 : 0;
    if (aOnline !== bOnline) {
      return bOnline - aOnline;
    }

    // 2. 状态优先级（join me最优先）
    const aPriority = getStatusPriority(a.status);
    const bPriority = getStatusPriority(b.status);
    if (aPriority !== bPriority) {
      return bPriority - aPriority;
    }

    // 3. 位置类型（实例中优先）
    const aType = getLocationTypePriority(a.location);
    const bType = getLocationTypePriority(b.location);
    if (aType !== bType) {
      return aType - bType;
    }

    // 4. 相同世界聚集（提取worldId）
    const aWorldId = extractWorldId(a.location);
    const bWorldId = extractWorldId(b.location);
    if (aWorldId && bWorldId && aWorldId !== bWorldId) {
      return aWorldId.localeCompare(bWorldId);
    }

    // 5. 离线按最后登录时间（最近的在前）
    if (a.status === 'offline' && b.status === 'offline') {
      const aTime = new Date(a.lastLogin || 0).getTime();
      const bTime = new Date(b.lastLogin || 0).getTime();
      if (aTime !== bTime) {
        return bTime - aTime; // 降序：最近的在前
      }
    }

    // 6. 名称排序
    return a.displayName.localeCompare(b.displayName, 'zh-CN');
  });
}

/**
 * 按实例分组好友（同一实例的好友在一起）
 * 
 * @param friends 好友列表
 * @returns 按实例分组的好友列表
 */
export function groupFriendsByInstance<T extends Friend>(friends: T[]): Array<{
  worldId: string;
  location: string;
  friends: T[];
}> {
  const groups = new Map<string, T[]>();

  // 分组
  friends.forEach((friend) => {
    const worldId = extractWorldId(friend.location);
    if (!worldId || friend.status === 'offline') return;

    if (!groups.has(worldId)) {
      groups.set(worldId, []);
    }
    groups.get(worldId)!.push(friend);
  });

  // 转换为数组并按人数排序
  const result = Array.from(groups.entries())
    .map(([worldId, groupFriends]) => ({
      worldId,
      location: groupFriends[0].location || '',
      friends: sortFriendsByPriority(groupFriends),
    }))
    .filter((group) => group.friends.length > 1) // 只显示2人以上的分组
    .sort((a, b) => b.friends.length - a.friends.length); // 按人数降序

  return result;
}
