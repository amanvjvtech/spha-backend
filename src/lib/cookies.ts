import type { CookieOptions } from "express";
import ms, { type StringValue } from "ms";
import { envConfig } from "../config/env.config.js";

/** The cookie the refresh token is stored in. */
export const REFRESH_TOKEN_COOKIE = "refreshToken";

const baseOptions: CookieOptions = {
  httpOnly: true,
  // Browsers do not send a secure cookie over plain http, which local development uses.
  secure: envConfig.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

/** Options for `res.cookie`. The cookie lives as long as the refresh token. */
export const getRefreshTokenCookieOptions = (): CookieOptions => ({
  ...baseOptions,
  maxAge: ms(envConfig.REFRESH_TOKEN_EXPIRES_IN as StringValue),
});

/** Options for `res.clearCookie`. They must match how the cookie was set. */
export const getClearCookieOptions = (): CookieOptions => ({ ...baseOptions });
