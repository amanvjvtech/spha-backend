import type { AccessTokenPayload } from "./token.schema.js";

/**
 * @description The caller behind an authenticated request, resolved from the access token
 * and attached to `req.user`.
 *
 * Derived from {@link AccessTokenPayload} rather than declared separately, so the type and
 * the token that populates it cannot drift apart.
 */
export type AuthenticatedUser = AccessTokenPayload["data"];

/**
 * @description Details about the device a session was created from, derived from the
 * request headers.
 *
 * Every field is nullable because every one of them comes from a header the client controls
 * and may simply omit.
 */
export type ClientInfo = {
  userAgent: string | null;
  ipAddress: string | null;
  deviceName: string | null;
};
