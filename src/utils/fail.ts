import { ApiError, type ApiErrorInput } from "./api.error.js";

/**
 * @description Throws an {@link ApiError}.
 *
 * The `never` return type is the point: it lets TypeScript narrow at the call site, so
 * after an early-exit guard the compiler knows the value is defined.
 *
 * @param input - Status code, message and optional field-level errors.
 * @throws {ApiError} Always.
 *
 * @example
 * ```ts
 * const user = await repo.findById(id);
 * if (!user) fail({ statusCode: 404, message: "User not found" });
 * user.email; // narrowed to non-null - no `!` needed
 * ```
 */
export const fail = (input: ApiErrorInput): never => {
  throw new ApiError(input);
};
