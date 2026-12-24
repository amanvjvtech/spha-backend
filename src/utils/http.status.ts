/**
 * @description The HTTP status codes used across the services, named so call sites read as
 * intent (`HTTP_STATUS.UNAUTHORIZED`) rather than as a magic number (`401`).
 *
 * Not exhaustive by design — a code earns a place here when a service actually returns it.
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

/** Union of the status codes declared in {@link HTTP_STATUS}. */
export type HttpStatus = (typeof HTTP_STATUS)[keyof typeof HTTP_STATUS];
