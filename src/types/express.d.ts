import type { AuthenticatedUser } from "./user.js";

declare global {
  namespace Express {
    interface Request {
      /** Set by `requireAuth`. Read it with `getAuthUser(req)`. */
      user?: AuthenticatedUser;
    }
  }
}
