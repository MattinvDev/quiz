import 'server-only';
import { z } from 'zod';

import { ApiErrorBody, ApiErrorCode, codeForStatus } from './api-error';

/** Thrown inside a route handler to end it with an error response (see `handle`). */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const errorResponse = (status: number, message: string, details?: unknown) =>
  Response.json(
    { error: { code: codeForStatus(status), message, ...(details ? { details } : {}) } } satisfies ApiErrorBody,
    { status },
  );

/** Wraps a route handler: `HttpError`s become their response, anything else a logged 500. */
export const handle =
  <Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) =>
  async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof HttpError) return errorResponse(error.status, error.message, error.details);

      console.error(error);

      return errorResponse(500, 'Internal server error.');
    }
  };

/** Parses a JSON body with a zod schema; 400 for invalid JSON, 422 with the issues for invalid data. */
export const readBody = async <Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.output<Schema>> => {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, 'Request body must be JSON.');
  }

  const result = schema.safeParse(body);

  if (!result.success) {
    throw new HttpError(422, 'Invalid request body.', z.flattenError(result.error).fieldErrors);
  }

  return result.data;
};

export const uuidParam = (value: string) => {
  if (!z.uuid().safeParse(value).success) throw new HttpError(404, 'Not found.');

  return value;
};

export { ApiErrorCode };
