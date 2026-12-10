import { z } from 'zod';

import { ApiError, ApiErrorBody, ApiErrorCode, codeForStatus } from './api-error';

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  query?: Record<string, string | number>;
};

/**
 * Calls one of our own `/api` routes and parses the JSON answer with `schema`. Throws an `ApiError`: with the API's
 * code for an error response, `NETWORK_ERROR` when the server can't be reached, `INVALID_RESPONSE` when the data does
 * not match the schema.
 */
export const apiRequest = async <Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  { method = 'GET', body, headers, query }: RequestOptions = {},
): Promise<z.output<Schema>> => {
  const url = query ? `${path}?${new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)]))}` : path;
  let response: Response;

  try {
    response = await fetch(url, {
      method,
      cache: 'no-store',
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, ApiErrorCode.NetworkError, 'The server could not be reached.');
  }

  const data: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const error = (data as Partial<ApiErrorBody> | undefined)?.error;

    throw new ApiError(
      response.status,
      error?.code ?? codeForStatus(response.status),
      error?.message ?? response.statusText,
    );
  }

  const parsed = schema.safeParse(data);

  if (!parsed.success) {
    console.error(`Unexpected response from ${path}`, parsed.error);

    throw new ApiError(response.status, ApiErrorCode.InvalidResponse, 'The server sent data we could not read.');
  }

  return parsed.data;
};
