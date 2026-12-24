import type { NextFunction, Request, Response } from "express";
import { envConfig } from "../config/env.config.js";
import { logger } from "../logger/logger.js";
import type { ErrorType } from "../types/error.types.js";
import { ApiError } from "../utils/api.error.js";
import { HTTP_STATUS } from "../utils/http.status.js";

const isDevelopment = envConfig.NODE_ENV === "development";

/**
 * @description Turns every failure into the same JSON error shape. Mount it last.
 *
 * Express recognises an error handler by its four parameters, so the unused ones must stay.
 */
export const errorHandler = (
  err: Error & { statusCode?: number; errors?: ErrorType[] },
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const statusCode = err.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR;

  // Prisma and driver errors name tables, columns and hosts. Outside development the client
  // gets a generic message and only the log keeps the detail.
  const hideMessage = !isDevelopment && !ApiError.is(err) && statusCode >= 500;

  logger.error(`Error message ${err.message}. Error Stack ${err.stack}`);

  res.status(statusCode).json({
    success: false,
    statusCode,
    message:
      hideMessage || !err.message ? "Internal server error" : err.message,
    errors: err.errors,
    stack: isDevelopment ? err.stack : undefined,
  });
};
