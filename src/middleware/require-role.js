import { fromNodeHeaders } from "better-auth/node";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { ObjectId } from "mongodb";

import { auth } from "../lib/auth.js";
import { sendError } from "../lib/http-error.js";
import { isRole } from "../lib/roles.js";
import { userCollection } from "../modules/identity/user.model.js";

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

async function resolveLiveUser(rawUser) {
  if (!rawUser) return null;
  const id = rawUser.id ?? rawUser.sub;
  let dbUser = null;
  if (typeof id === "string" && ObjectId.isValid(id)) {
    dbUser = await userCollection.findOne({ _id: new ObjectId(id) });
  }
  if (!dbUser && typeof rawUser.email === "string") {
    dbUser = await userCollection.findOne({ email: rawUser.email });
  }
  if (!dbUser) return null;
  return {
    id: dbUser._id.toHexString(),
    name: dbUser.name,
    email: dbUser.email,
    image: dbUser.image ?? null,
    role: dbUser.role ?? "user",
    sellerStatus: dbUser.sellerStatus ?? null,
    isBanned: Boolean(dbUser.isBanned),
  };
}

export function requireRole(...allowed) {
  return async (req, res, next) => {
    try {
      let rawUser = null;
      let session = null;

      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7).trim();
        const { payload } = await jwtVerify(token, getJwks());
        rawUser = payload;
      } else {
        session = await auth.api.getSession({
          headers: fromNodeHeaders(req.headers),
        });
        rawUser = session?.user ?? null;
      }

      const user = await resolveLiveUser(rawUser);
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

      res.locals.session = { ...(session ?? {}), user };
      next();
    } catch {
      sendError(res, 401, "UNAUTHENTICATED", "Invalid or expired token.");
    }
  };
}

export function requireApprovedSeller(req, res, next) {
  const user = res.locals.session?.user;
  if (!user) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }
  if (user.role === "admin") {
    next();
    return;
  }
  if (user.role !== "seller" || user.sellerStatus !== "approved") {
    sendError(
      res,
      403,
      "SELLER_NOT_APPROVED",
      "Your seller account is awaiting admin approval."
    );
    return;
  }
  next();
}
