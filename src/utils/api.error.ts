import type { ErrorType } from "../types/error.types.js";

/**
 * @description Everything needed to construct an {@link ApiError}.
 */
export type ApiErrorInput = {
  /** HTTP status the error middleware will respond with. */
  statusCode: number;
  /** Message returned to the client — assume it is user-visible, so no internals. */
  message: string;
  /** Field-level details, typically from a failed schema validation. */
  errors?: ErrorType[];
};

/**
 * @description An Error that carries an HTTP status code, so any layer can throw and the
 * error middleware can turn it into a correct response without a chain of instanceof checks.
 *
 * Deliberately transport-agnostic — no express import — so services, token verification and
 * background jobs can all throw the same type.
 *
 * @example
 * ```ts
 * throw new ApiError({ statusCode: 422, message: "Event is already full" });
 * ```
 *
 * Prefer a named exception from `exceptions.ts` when one fits.
 */
export class ApiError extends Error {
  /** HTTP status this error maps to. */
  readonly statusCode: number;
  /** Always false. Mirrors the `success` field of the JSON error envelope. */
  readonly success = false as const;
  /** Field-level details, when the failure was a validation failure. */
  readonly errors?: ErrorType[];

  constructor({ statusCode, message, errors }: ApiErrorInput) {
    super(message);

    // The name of the class actually thrown, e.g. "NotFoundException", for the logs.
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.errors = errors;

    // Drops the constructor frame so the top of the stack is the line that actually failed.
    // Optional-called because it is a V8 extension and absent on other runtimes.
    Error.captureStackTrace?.(this, new.target);
  }

  /** Whether a caught value is an error the application threw on purpose. */
  static is(error: unknown): error is ApiError {
    return error instanceof ApiError;
  }
}
