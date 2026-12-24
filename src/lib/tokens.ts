import jwt from "jsonwebtoken";
import type { StringValue } from "ms";
import type { ZodType } from "zod";
import { envConfig } from "../config/env.config.js";
import {
  AccessTokenPayloadSchema,
  RefreshTokenPayloadSchema,
} from "../types/token.schema.js";
import type { AuthenticatedUser } from "../types/user.js";
import { fail } from "../utils/fail.js";
import { HTTP_STATUS } from "../utils/http.status.js";

/** Pinned on verify too, so a token cannot choose its own algorithm. */
const JWT_ALGORITHM = "HS256";

const signToken = (payload: object, secret: string, expiresIn: string) =>
  jwt.sign(payload, secret, {
    // The env schema has already checked the duration format.
    expiresIn: expiresIn as StringValue,
    algorithm: JWT_ALGORITHM,
  });

/** Checks signature, expiry and payload shape. Any failure is the same 401. */
const verifyToken = <T>(
  token: string,
  secret: string,
  schema: ZodType<T>,
  message: string,
): T => {
  try {
    return schema.parse(
      jwt.verify(token, secret, { algorithms: [JWT_ALGORITHM] }),
    );
  } catch {
    return fail({ statusCode: HTTP_STATUS.UNAUTHORIZED, message });
  }
};

/** Short-lived token sent in the `Authorization` header. */
export const accessTokens = {
  sign: (data: AuthenticatedUser): string =>
    signToken(
      { data },
      envConfig.ACCESS_TOKEN_SECRET,
      envConfig.ACCESS_TOKEN_EXPIRES_IN,
    ),
  verify: (token: string) =>
    verifyToken(
      token,
      envConfig.ACCESS_TOKEN_SECRET,
      AccessTokenPayloadSchema,
      "Invalid or expired access token",
    ),
};

export type RefreshTokenClaims = {
  userId: string;
  sessionId: string;
  /** Unique per token, e.g. `randomUUID()`, so two tokens are never identical. */
  jti: string;
};

/** Long-lived token used only to get a new access token. */
export const refreshTokens = {
  sign: ({ userId, sessionId, jti }: RefreshTokenClaims): string =>
    signToken(
      { id: userId, sid: sessionId, jti },
      envConfig.REFRESH_TOKEN_SECRET,
      envConfig.REFRESH_TOKEN_EXPIRES_IN,
    ),
  verify: (token: string) =>
    verifyToken(
      token,
      envConfig.REFRESH_TOKEN_SECRET,
      RefreshTokenPayloadSchema,
      "Invalid or expired refresh token",
    ),
};
