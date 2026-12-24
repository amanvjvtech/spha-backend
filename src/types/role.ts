import { z } from "zod";

/**
 * @description Source of truth for user roles across every app and service.
 *
 * Must stay in step with the Prisma `Role` enum once the auth module adds it.
 */
export const ROLES = ["USER", "ADMIN"] as const;

/** Zod schema over {@link ROLES}, for validating a role off the wire or out of a token. */
export const RoleSchema = z.enum(ROLES);

/** A single role. */
export type Role = (typeof ROLES)[number];
