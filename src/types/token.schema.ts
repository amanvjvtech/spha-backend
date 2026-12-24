import { z } from "zod";
import { RoleSchema } from "./role.js";

/**
 * @description Shape of the signed access-token payload.
 *
 * Token payloads are *parsed* against this rather than cast, so a malformed or outdated
 * token — for example one issued before sessions existed, which carries no `sessionId` —
 * fails at the boundary instead of reaching the database as `undefined`.
 *
 * Deliberately not `.strict()`: `jsonwebtoken` adds its own `iat` and `exp` claims, and a
 * strict schema would reject every real token.
 */
export const AccessTokenPayloadSchema = z.object({
  data: z.object({
    id: z.uuid(),
    email: z.email(),
    role: RoleSchema,
    sessionId: z.uuid(),
  }),
});

/** The claims carried by an access token. */
export type AccessTokenPayload = z.infer<typeof AccessTokenPayloadSchema>;

/**
 * @description Shape of the signed refresh-token payload.
 *
 * Kept minimal on purpose — a refresh token is long-lived and is stored by the client, so
 * it carries identifiers to look things up with, never user data to trust directly.
 *
 * - `id`  — the user the token belongs to.
 * - `sid` — the session it was issued for, so rotation can target one device.
 * - `jti` — a per-issue unique id, which makes each rotation produce a distinct token even
 *   when every other claim is identical.
 */
export const RefreshTokenPayloadSchema = z.object({
  id: z.uuid(),
  sid: z.uuid(),
  jti: z.string().min(1),
});

/** The claims carried by a refresh token. */
export type RefreshTokenPayload = z.infer<typeof RefreshTokenPayloadSchema>;
