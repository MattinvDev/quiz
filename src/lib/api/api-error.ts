/** Error codes shared by the API responses and the client (translations live under `apiError.codes`). */
export enum ApiErrorCode {
  BadRequest = 'BAD_REQUEST',
  Unauthorized = 'UNAUTHORIZED',
  Forbidden = 'FORBIDDEN',
  NotFound = 'NOT_FOUND',
  Conflict = 'CONFLICT',
  ValidationFailed = 'VALIDATION_FAILED',
  InternalError = 'INTERNAL_ERROR',
  NetworkError = 'NETWORK_ERROR',
  InvalidResponse = 'INVALID_RESPONSE',
  Unknown = 'UNKNOWN',
}

const codeByStatus: Record<number, ApiErrorCode> = {
  400: ApiErrorCode.BadRequest,
  401: ApiErrorCode.Unauthorized,
  403: ApiErrorCode.Forbidden,
  404: ApiErrorCode.NotFound,
  409: ApiErrorCode.Conflict,
  422: ApiErrorCode.ValidationFailed,
  500: ApiErrorCode.InternalError,
};

/** Error body of every failed API response. */
export type ApiErrorBody = { error: { code: ApiErrorCode; message: string; details?: unknown } };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** A 4xx gives the same answer when retried; network and server errors may not. */
  get isRetryable() {
    return this.status === 0 || this.status >= 500;
  }
}

export const codeForStatus = (status: number) => codeByStatus[status] ?? ApiErrorCode.Unknown;

/** Normalises anything a request threw into an `ApiError`. */
export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;

  return new ApiError(0, ApiErrorCode.Unknown, error instanceof Error ? error.message : String(error));
};

export const isNotFoundError = (error: unknown) => error instanceof ApiError && error.status === 404;
