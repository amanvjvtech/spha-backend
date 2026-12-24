import type { ZodError } from "zod";
import type { ErrorType } from "../types/error.types.js";

/**
 * @description Flattens a `ZodError` into the `{ field, message }[]` shape the API returns,
 * so a validation failure looks the same whether it came from a request body, a query
 * string, an environment variable or a JWT payload.
 *
 * @typeParam T - The type the schema was validating; inferred from the error.
 * @param error - The error from a failed `safeParse`.
 * @returns One entry per issue, in the order zod reported them.
 *
 * @example
 * ```ts
 * const result = schema.safeParse(input);
 * if (!result.success) {
 *   fail({ statusCode: 400, message: "Validation error", errors: parseZodError(result.error) });
 * }
 * ```
 */
export const parseZodError = <T>(error: ZodError<T>): ErrorType[] => {
  return error.issues.map((issue) => ({
    // Root-level issues have an empty path, which correctly joins to "".
    field: issue.path.join("."),
    message: issue.message,
  }));
};
