import type { ErrorType } from "../types/error.types.js";
import { ApiError } from "./api.error.js";
import { HTTP_STATUS } from "./http.status.js";

/*
 * Throw these from any layer; the error middleware turns them into the response:
 *
 *   if (!event) throw new NotFoundException("Event not found");
 *
 * The message is sent to the client, so keep internal details out of it. For a status that
 * is not listed here, throw `ApiError` directly.
 */

/** 400: the request is invalid. `errors` lists the fields that are wrong. */
export class BadRequestException extends ApiError {
  constructor(message = "Bad request", errors?: ErrorType[]) {
    super({ statusCode: HTTP_STATUS.BAD_REQUEST, message, errors });
  }
}

/** 401: the caller is not logged in, or their token or credentials are wrong. */
export class UnauthorizedException extends ApiError {
  constructor(message = "Authentication required") {
    super({ statusCode: HTTP_STATUS.UNAUTHORIZED, message });
  }
}

/** 403: the caller is logged in but not allowed to do this. */
export class ForbiddenException extends ApiError {
  constructor(message = "Insufficient permissions") {
    super({ statusCode: HTTP_STATUS.FORBIDDEN, message });
  }
}

/** 404: the requested thing does not exist. */
export class NotFoundException extends ApiError {
  constructor(message = "Not found") {
    super({ statusCode: HTTP_STATUS.NOT_FOUND, message });
  }
}

/** 409: the request clashes with existing data, such as an email already in use. */
export class ConflictException extends ApiError {
  constructor(message = "Already exists") {
    super({ statusCode: HTTP_STATUS.CONFLICT, message });
  }
}

/** 429: the caller has sent too many requests. */
export class TooManyRequestsException extends ApiError {
  constructor(message = "Too many requests") {
    super({ statusCode: HTTP_STATUS.TOO_MANY_REQUESTS, message });
  }
}

/** 503: something the API depends on is down. */
export class ServiceUnavailableException extends ApiError {
  constructor(message = "Service unavailable") {
    super({ statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE, message });
  }
}
