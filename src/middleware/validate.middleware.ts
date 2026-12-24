import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { fail } from "../utils/fail.js";
import { HTTP_STATUS } from "../utils/http.status.js";
import { parseZodError } from "../utils/parse.zod.error.js";

/** Which part of the request to validate. */
export type ValidateTarget = "body" | "query" | "params" | "cookies";

/**
 * @description Validates one part of the request against a zod schema and replaces it with
 * the parsed result, so handlers downstream see coerced, trimmed, typed data rather than
 * raw strings.
 *
 * @typeParam T - The shape the schema produces.
 * @param schema - The schema to validate against.
 * @param target - Which part of the request to read and replace. Defaults to `"body"`.
 * @returns An express middleware.
 * @throws {ApiError} 400 with per-field errors when validation fails.
 *
 * @example
 * ```ts
 * router.post("/register", validate(RegisterUserSchema), authController.register);
 * ```
 */
export const validate =
  <T>(schema: ZodType<T>, target: ValidateTarget = "body") =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      fail({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: "Validation error",
        errors: parseZodError(result.error),
      });
    }

    // Not a plain assignment: under Express 5 `req.query` is a getter with no setter, so
    // `req.query = ...` throws. Defining an own property works for every target.
    Object.defineProperty(req, target, {
      value: result.data,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    next();
  };
