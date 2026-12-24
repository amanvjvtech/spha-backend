import type { Response } from "express";
import { HTTP_STATUS } from "./http.status.js";

/** Free-form extras (pagination, counts) attached alongside `data`. */
type Meta = Record<string, unknown>;

/** Arguments to {@link ApiResponse.success}. */
interface SuccessOptions<T> {
  /** The express response to write to. */
  res: Response;
  message: string;
  data?: T;
  /** Defaults to 200. */
  statusCode?: number;
  meta?: Meta;
}

/**
 * @description The response envelope every endpoint returns: `statusCode`, `success`,
 * `message`, and optional `data` and `meta`.
 *
 * A single shape across every route is what lets a client write one response handler
 * instead of one per endpoint.
 *
 * @typeParam T - The payload type carried in `data`.
 */
export default class ApiResponse<T = unknown> {
  readonly statusCode: number;
  readonly message: string;
  readonly data: T | null;
  readonly success: boolean;
  readonly meta?: Meta;

  constructor({
    statusCode,
    message,
    data = null,
    meta,
  }: {
    statusCode: number;
    message: string;
    data?: T | null;
    meta?: Meta;
  }) {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
    this.meta = meta;
  }

  /**
   * @description Sends a success envelope as JSON.
   *
   * `data` and `meta` are omitted from the body entirely when not supplied, rather than
   * serialised as `null` — a 204-style response should not carry `"data": null`.
   *
   * @typeParam T - The payload type.
   * @param options - See {@link SuccessOptions}.
   * @returns The express response, so a handler can `return ApiResponse.success(...)`.
   *
   * @example
   * ```ts
   * ApiResponse.success({ res, message: "Logged in", data: { accessToken } });
   * ```
   */
  static success<T>({
    res,
    message,
    data,
    statusCode = HTTP_STATUS.OK,
    meta,
  }: SuccessOptions<T>) {
    const response = new ApiResponse({ statusCode, message, data, meta });

    return res.status(statusCode).json({
      success: response.success,
      statusCode: response.statusCode,
      message: response.message,
      ...(data !== undefined && { data }),
      ...(meta && { meta: response.meta }),
    });
  }
}
