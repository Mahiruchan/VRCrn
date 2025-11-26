import {useCallback, useMemo, useState} from 'react';

import {logger} from '@/utils/logger';

const MODULE = 'useList';

interface UseListOptions<T> {
  data: T[];
  searchQuery?: string;
  filterFn?: (item: T, query: string) => boolean;
  sortFn?: (a: T, b: T) => number;
  refreshFn?: () => Promise<void>;
}

interface UseListReturn<T> {
  filteredData: T[];
  refreshing: boolean;
  onRefresh: () => Promise<void>;
}

/**
 * 列表渲染帮助 Hook
 */
export function useList<T>({
  data,
  searchQuery = '',
  filterFn,
  sortFn,
  refreshFn,
}: UseListOptions<T>): UseListReturn<T> {
  const [refreshing, setRefreshing] = useState(false);

  // 计算缓存：使用 useMemo 缓存过滤与排序结果，减少重复计算
  const filteredData = useMemo(() => {
    let result = [...data];

    // 搜索过滤
    if (searchQuery && filterFn) {
      result = result.filter(item => filterFn(item, searchQuery));
    }

    // 排序
    if (sortFn) {
      result.sort(sortFn);
    }

    return result;
  }, [data, searchQuery, filterFn, sortFn]);

  // 引用稳定：使用 useCallback 固定刷新函数引用，避免因函数变化导致的子组件重渲
  const onRefresh = useCallback(async () => {
    if (!refreshFn) return;

    setRefreshing(true);
    try {
      await refreshFn();
    } catch (error) {
      logger.error(MODULE, 'Refresh failed', error);
    } finally {
      setRefreshing(false);
    }
  }, [refreshFn]);

  return {
    filteredData,
    refreshing,
    onRefresh,
  };
}

/**
 * 带分页的列表渲染帮助 Hook
 */
export function usePaginatedList<T>({
  data,
  pageSize = 20,
  ...otherOptions
}: UseListOptions<T> & {
  pageSize?: number;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  
  const { filteredData, ...rest } = useList({
    data,
    ...otherOptions,
  });

  // 分页切片：根据当前页返回数据子集
  const paginatedData = useMemo(() => {
    return filteredData.slice(0, currentPage * pageSize);
  }, [filteredData, currentPage, pageSize]);

  const loadMore = useCallback(() => {
    if (paginatedData.length < filteredData.length) {
      setCurrentPage(prev => prev + 1);
    }
  }, [paginatedData.length, filteredData.length]);

  const hasMore = paginatedData.length < filteredData.length;

  return {
    filteredData: paginatedData,
    hasMore,
    loadMore,
    ...rest,
  };
}
