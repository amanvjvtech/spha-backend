import type { NextFunction, Request, Response } from "express";
import { accessTokens } from "../lib/tokens.js";
import { logger } from "../logger/logger.js";
import type { Role } from "../types/role.js";
import type { AuthenticatedUser } from "../types/user.js";
import { fail } from "../utils/fail.js";
import { HTTP_STATUS } from "../utils/http.status.js";

/** Returns the token from `Authorization: Bearer <token>`, or null for anything else. */
const getBearerToken = (header: string | undefined): string | null => {
  const [scheme, token, ...rest] = header?.trim().split(/\s+/) ?? [];
  if (scheme?.toLowerCase() !== "bearer" || !token || rest.length) return null;

  return token;
};

/**
 * @description Verifies the access token and attaches the caller to `req.user`.
 *
 * Does not query the database, so a revoked session's access token works until it expires.
 *
 * @throws {ApiError} 401 when the token is missing, invalid or expired.
 *
 * @example
 * ```ts
 * router.post("/", requireAuth, requireRole("ADMIN"), eventController.create);
 * // inside the controller
 * const user = getAuthUser(req); // { id, email, role, sessionId }
 * ```
 */
export const requireAuth = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const token = getBearerToken(req.get("authorization"));

  if (!token) {
    return fail({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      message: "Authentication required",
    });
  }

  req.user = accessTokens.verify(token).data;
  next();
};

/**
 * @description Reads the caller off a request that has passed through `requireAuth`.
 *
 * @throws {ApiError} 401 when the route is not protected. The log names the real cause.
 */
export const getAuthUser = (req: Request): AuthenticatedUser => {
  if (!req.user) {
    logger.error("getAuthUser() was called on a route without requireAuth");
    return fail({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      message: "Authentication required",
    });
  }

  return req.user;
};

/**
 * @description Allows only the given roles. Mount it after `requireAuth`.
 *
 * @throws {ApiError} 403 when the caller's role is not listed.
 */
export const requireRole =
  (...allowed: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!allowed.includes(getAuthUser(req).role)) {
      fail({
        statusCode: HTTP_STATUS.FORBIDDEN,
        message: "Insufficient permissions",
      });
    }

    next();
  };
