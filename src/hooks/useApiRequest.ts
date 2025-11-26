import {useCallback, useState} from 'react';

import i18n from '@/i18n';
import {useToastStore} from '@/store/toast';

interface UseApiRequestOptions<T> {
  onSuccess?: (data: T) => void;
  onError?: (error: Error) => void;
  showToast?: boolean;
  successMessage?: string;
  errorMessage?: string;
}

interface UseApiRequestReturn<T> {
  loading: boolean;
  error: Error | null;
  data: T | null;
  execute: () => Promise<void>;
  reset: () => void;
}

/**
 * 统一API请求Hook
 */
export function useApiRequest<T>(
  apiFunc: () => Promise<T>,
  options?: UseApiRequestOptions<T>,
): UseApiRequestReturn<T> {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<T | null>(null);
  const {showSuccess, showError} = useToastStore();

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiFunc();
      setData(result);

      // 成功回调
      options?.onSuccess?.(result);

      // 显示成功Toast
      if (options?.showToast && options?.successMessage) {
        showSuccess(options.successMessage);
      }
    } catch (err) {
      const caughtError = err as Error;
      setError(caughtError);

      // 错误回调
      options?.onError?.(caughtError);

      // 显示错误Toast
      if (options?.showToast) {
        showError(options?.errorMessage || caughtError.message || i18n.t('errors.request_failed'));
      }

      throw caughtError; // 重新抛出以便调用方处理
    } finally {
      setLoading(false);
    }
  }, [apiFunc, options, showSuccess, showError]);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);

  return {
    loading,
    error,
    data,
    execute,
    reset,
  };
}

/**
 * 带自动执行的API请求Hook
 */
export function useAutoApiRequest<T>(
  apiFunc: () => Promise<T>,
  options?: UseApiRequestOptions<T> & {
    enabled?: boolean; // 是否自动执行
  },
): UseApiRequestReturn<T> {
  const result = useApiRequest(apiFunc, options);

  const {execute} = result;
  const enabled = options?.enabled ?? true;

  // 自动执行
  useState(() => {
    if (enabled) {
      execute();
    }
  });

  return result;
}
