import type { NextFunction, Request, Response } from "express";

/**
 * @description Wraps a route handler so a rejected promise reaches the error middleware
 * instead of becoming an unhandled rejection.
 *
 * Express 5 forwards rejections from async handlers on its own, but only for handlers it
 * recognises as returning a promise. Wrapping explicitly keeps the behaviour identical for
 * sync throws, async throws, and handlers that conditionally return a promise.
 *
 * @param requestHandler - The handler to wrap. May be sync or async.
 * @returns A handler express can mount.
 *
 * @example
 * ```ts
 * router.post("/login", asyncHandler(async (req, res) => {
 *   const data = await authService.login(req.body);
 *   ApiResponse.success({ res, message: "Logged in", data });
 * }));
 * ```
 */
export const asyncHandler = (
  requestHandler: (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => Promise<void> | void,
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(requestHandler(req, res, next)).catch(next);
  };
};
