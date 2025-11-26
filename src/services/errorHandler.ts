/**
 * 统一错误处理服务
 * 
 * 定义标准的错误类型和错误处理逻辑
 */

import type {AxiosError} from 'axios';
import axios from 'axios';
import i18n from '@/i18n';

import {logger} from '@/utils/logger';

const MODULE = 'ErrorHandler';

/**
 * API 错误码
 */
export enum ApiErrorCode {
  // 网络错误
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  
  // 认证错误
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  TWO_FACTOR_REQUIRED = 'TWO_FACTOR_REQUIRED',
  
  // 客户端错误
  BAD_REQUEST = 'BAD_REQUEST',
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  
  // 服务器错误
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  
  // 业务错误
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  
  // 未知错误
  UNKNOWN = 'UNKNOWN',
}

/**
 * API 错误类
 */
export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;
  public readonly data?: unknown;
  public readonly originalError?: Error;

  constructor(
    code: ApiErrorCode,
    message: string,
    status: number = 0,
    data?: unknown,
    originalError?: Error,
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.data = data;
    this.originalError = originalError;

    // 保持正确的原型链
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /**
   * 判断是否为认证错误
   */
  isAuthError(): boolean {
    return (
      this.code === ApiErrorCode.UNAUTHORIZED ||
      this.code === ApiErrorCode.FORBIDDEN ||
      this.code === ApiErrorCode.INVALID_CREDENTIALS ||
      this.code === ApiErrorCode.TWO_FACTOR_REQUIRED
    );
  }

  /**
   * 判断是否为网络错误
   */
  isNetworkError(): boolean {
    return (
      this.code === ApiErrorCode.NETWORK_ERROR ||
      this.code === ApiErrorCode.TIMEOUT
    );
  }

  /**
   * 判断是否为服务器错误
   */
  isServerError(): boolean {
    return (
      this.code === ApiErrorCode.INTERNAL_ERROR ||
      this.code === ApiErrorCode.SERVICE_UNAVAILABLE
    );
  }

  /**
   * 获取用户友好的错误消息
   */
  getUserMessage(): string {
    switch (this.code) {
      case ApiErrorCode.NETWORK_ERROR:
        return i18n.t('errors.network_error');
      case ApiErrorCode.TIMEOUT:
        return i18n.t('errors.timeout');
      case ApiErrorCode.UNAUTHORIZED:
        return i18n.t('errors.unauthorized');
      case ApiErrorCode.FORBIDDEN:
        return i18n.t('errors.forbidden');
      case ApiErrorCode.INVALID_CREDENTIALS:
        return i18n.t('errors.invalid_credentials');
      case ApiErrorCode.TWO_FACTOR_REQUIRED:
        return i18n.t('errors.two_factor_required');
      case ApiErrorCode.BAD_REQUEST:
        return i18n.t('errors.bad_request');
      case ApiErrorCode.NOT_FOUND:
        return i18n.t('errors.not_found');
      case ApiErrorCode.VALIDATION_ERROR:
        return i18n.t('errors.validation_error');
      case ApiErrorCode.INTERNAL_ERROR:
        return i18n.t('errors.internal_error');
      case ApiErrorCode.SERVICE_UNAVAILABLE:
        return i18n.t('errors.service_unavailable');
      case ApiErrorCode.RATE_LIMIT_EXCEEDED:
        return i18n.t('errors.rate_limit_exceeded');
      case ApiErrorCode.INSUFFICIENT_PERMISSIONS:
        return i18n.t('errors.insufficient_permissions');
      default:
        return this.message || i18n.t('errors.unknown');
    }
  }

  /**
   * 转换为日志对象
   */
  toLogObject(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      status: this.status,
      data: this.data,
      stack: this.stack,
    };
  }
}

/**
 * 错误处理器
 */
export class ErrorHandler {
  /**
   * 处理 API 错误
   */
  static handleApiError(error: unknown): ApiError {
    // 如果已经是 ApiError，直接返回
    if (error instanceof ApiError) {
      return error;
    }

    // 处理 Axios 错误
    if (axios.isAxiosError(error)) {
      return this.handleAxiosError(error);
    }

    // 处理普通 Error
    if (error instanceof Error) {
      logger.error(MODULE, 'Unhandled error', {
        message: error.message,
        stack: error.stack,
      });
      return new ApiError(
        ApiErrorCode.UNKNOWN,
        error.message,
        0,
        undefined,
        error,
      );
    }

    // 处理其他类型的错误
    logger.error(MODULE, 'Unknown error type', error);
    return new ApiError(
      ApiErrorCode.UNKNOWN,
      String(error),
      0,
      error,
    );
  }

  /**
   * 处理 Axios 错误
   */
  private static handleAxiosError(error: AxiosError): ApiError {
    const status = error.response?.status || 0;
    const data = error.response?.data;
    const message = this.extractErrorMessage(error);

    let code: ApiErrorCode;

    // 根据 HTTP 状态码确定错误类型
    if (!error.response) {
      // 网络错误或请求被取消
      code = error.code === 'ECONNABORTED' 
        ? ApiErrorCode.TIMEOUT 
        : ApiErrorCode.NETWORK_ERROR;
    } else {
      switch (status) {
        case 400:
          code = ApiErrorCode.BAD_REQUEST;
          break;
        case 401:
          code = ApiErrorCode.UNAUTHORIZED;
          break;
        case 403:
          code = ApiErrorCode.FORBIDDEN;
          break;
        case 404:
          code = ApiErrorCode.NOT_FOUND;
          break;
        case 422:
          code = ApiErrorCode.VALIDATION_ERROR;
          break;
        case 429:
          code = ApiErrorCode.RATE_LIMIT_EXCEEDED;
          break;
        case 500:
          code = ApiErrorCode.INTERNAL_ERROR;
          break;
        case 503:
          code = ApiErrorCode.SERVICE_UNAVAILABLE;
          break;
        default:
          code = status >= 500 
            ? ApiErrorCode.INTERNAL_ERROR 
            : ApiErrorCode.UNKNOWN;
      }
    }

    const apiError = new ApiError(code, message, status, data, error);

    logger.error(MODULE, `API error: ${code}`, {
      status,
      message,
      url: error.config?.url,
      method: error.config?.method,
      data: error.response?.data,
    });

    return apiError;
  }

  /**
   * 提取错误消息
   */
  private static extractErrorMessage(error: AxiosError): string {
    type ErrorResponse =
      | string
      | {error?: string | {message?: string}; message?: string}
      | Record<string, unknown>;
    const responseData = error.response?.data as ErrorResponse;

    // 尝试从响应中提取错误消息
    if (responseData) {
      if (typeof responseData === 'string') {
        return responseData;
      }
      const errField = (responseData as {error?: unknown}).error;
      if (typeof errField === 'object' && errField && 'message' in errField) {
        const msg = (errField as {message?: string}).message;
        if (typeof msg === 'string' && msg) return msg;
      }
      const msg2 = (responseData as {message?: unknown}).message;
      if (typeof msg2 === 'string' && msg2) return msg2;
      if (typeof errField === 'string' && errField) {
        return errField;
      }
    }

    // 使用默认消息
    return error.message || i18n.t('errors.request_failed');
  }

  /**
   * 检查是否需要重新登录
   */
  static shouldReLogin(error: ApiError): boolean {
    return (
      error.code === ApiErrorCode.UNAUTHORIZED ||
      error.code === ApiErrorCode.INVALID_CREDENTIALS
    );
  }

  /**
   * 检查是否可以重试
   */
  static canRetry(error: ApiError): boolean {
    return (
      error.isNetworkError() ||
      error.code === ApiErrorCode.TIMEOUT ||
      error.code === ApiErrorCode.SERVICE_UNAVAILABLE
    );
  }
}

// 导出便捷函数
export const handleApiError = ErrorHandler.handleApiError;
export const shouldReLogin = ErrorHandler.shouldReLogin;
export const canRetry = ErrorHandler.canRetry;
