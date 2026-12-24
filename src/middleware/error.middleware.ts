import type { NextFunction, Request, Response } from "express";
import { envConfig } from "../config/env.config.js";
import { Prisma } from "../generated/prisma/client.js";
import { logger } from "../logger/logger.js";
import type { ErrorType } from "../types/error.types.js";
import { ApiError } from "../utils/api.error.js";
import { ConflictException, NotFoundException } from "../utils/exceptions.js";
import { HTTP_STATUS } from "../utils/http.status.js";

const isDevelopment = envConfig.NODE_ENV === "development";

/**
 * Turns the Prisma errors a client can cause into the matching exception, so a service that
 * forgets to check does not answer with a 500. Throw your own exception in the service when
 * the client needs a more specific message.
 */
const fromPrismaError = (err: Error): Error => {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError)) return err;

  switch (err.code) {
    case "P2002": // Unique constraint failed
      return new ConflictException("Record already exists");
    case "P2025": // The record to update or delete was not found
      return new NotFoundException("Record not found");
    default:
      return err;
  }
};

/**
 * @description Turns every failure into the same JSON error shape. Mount it last.
 *
 * Express recognises an error handler by its four parameters, so the unused ones must stay.
 */
export const errorHandler = (
  thrown: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const err: Error & { statusCode?: number; errors?: ErrorType[] } =
    fromPrismaError(thrown);
  const statusCode = err.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR;

  // Prisma and driver errors name tables, columns and hosts. Outside development the client
  // gets a generic message and only the log keeps the detail.
  const hideMessage = !isDevelopment && !ApiError.is(err) && statusCode >= 500;

  logger.error(`Error message ${thrown.message}. Error Stack ${thrown.stack}`);

  res.status(statusCode).json({
    success: false,
    statusCode,
    message:
      hideMessage || !err.message ? "Internal server error" : err.message,
    errors: err.errors,
    stack: isDevelopment ? thrown.stack : undefined,
  });
};
