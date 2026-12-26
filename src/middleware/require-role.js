import { fromNodeHeaders } from "better-auth/node";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { auth } from "../lib/auth.js";
import { sendError } from "../lib/http-error.js";
import { isRole } from "../lib/roles.js";

let jwks = null;
function getJwks() {
  if (!jwks) {
    const base = (
      process.env.SERVER_HOST_URL ?? "http://localhost:5000"
    ).replace(/\/+$/, "");
    jwks = createRemoteJWKSet(new URL(`${base}/api/auth/jwks`));
  }
  return jwks;
}

/**
 * Resolves the Better Auth session from cookies or a Better Auth JWT Bearer
 * token, checks `isBanned`, and enforces `allowed` roles.
 */
export function requireRole(...allowed) {
  return async (req, res, next) => {
    try {
      let user = null;
      let session = null;

      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7).trim();
        const { payload } = await jwtVerify(token, getJwks());
        user = payload;
      } else {
        session = await auth.api.getSession({
          headers: fromNodeHeaders(req.headers),
        });
        user = session?.user ?? null;
      }

      if (!user) {
        sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
        return;
      }

      if (user.isBanned) {
        sendError(res, 403, "ACCOUNT_BANNED", "Your account has been banned.");
        return;
      }

      if (!isRole(user.role) || !allowed.includes(user.role)) {
        sendError(
          res,
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action."
        );
        return;
      }

      res.locals.session = session ?? { user };
      next();
    } catch (error) {
      next(error);
    }
  };
}
