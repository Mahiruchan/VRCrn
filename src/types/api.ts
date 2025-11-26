export class VRCApiError extends Error {
  public readonly statusCode: number;
  public readonly description: string;
  public readonly bodyText: string;

  constructor(statusCode: number, description: string, bodyText: string) {
    super(`${description}: ${bodyText}`);
    this.name = 'VRCApiError';
    this.statusCode = statusCode;
    this.description = description;
    this.bodyText = bodyText;
  }

  get isUnauthorized(): boolean {
    return this.statusCode === 401;
  }

  get isForbidden(): boolean {
    return this.statusCode === 403;
  }

  get isNotFound(): boolean {
    return this.statusCode === 404;
  }

  get isRateLimited(): boolean {
    return this.statusCode === 429;
  }
}

export enum AuthState {
  AUTHENTICATED = 'authenticated',
  NEED_2FA = 'need_2fa',
  UNAUTHORIZED = 'unauthorized',
  FORBIDDEN = 'forbidden',
  RATE_LIMITED = 'rate_limited',
  NETWORK_ERROR = 'network_error',
}

export interface AuthResult {
  state: AuthState;
  message?: string;
  requiresTwoFactorAuth?: string[];
}
