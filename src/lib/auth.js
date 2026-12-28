import "dotenv/config";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { client, db } from "../config/db.js";

const trustedOrigins = (
  process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const googleEnabled =
  Boolean(process.env.GOOGLE_CLIENT_ID) &&
  Boolean(process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  appName: "Bechedaw.com",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  database: mongodbAdapter(db, { client }),
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
  },
  ...(googleEnabled
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        },
      }
    : {}),
  plugins: [jwt()],
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "user",
        input: true,
      },
      sellerStatus: {
        type: "string",
        required: false,
        defaultValue: "pending",
        input: false,
      },
      isBanned: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      phone: {
        type: "string",
        required: false,
        input: false,
      },
      address: {
        type: "string",
        required: false,
        input: false,
      },
      businessName: {
        type: "string",
        required: false,
        input: false,
      },
      businessDescription: {
        type: "string",
        required: false,
        input: false,
      },
      wishlist: {
        type: "string[]",
        required: false,
        defaultValue: [],
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          let requestedRole = user.role === "seller" ? "seller" : "user";
          if (requestedRole === "user") {
            const cookieStr =
              ctx?.headers?.get?.("cookie") ??
              ctx?.request?.headers?.get?.("cookie") ??
              ctx?.context?.headers?.get?.("cookie") ??
              "";
            const match = cookieStr.match(/bechedaw_oauth_role=([^;]+)/);
            if (match && decodeURIComponent(match[1]).trim() === "seller") {
              requestedRole = "seller";
            }
          }
          return {
            data: {
              ...user,
              role: requestedRole,
              sellerStatus: requestedRole === "seller" ? "pending" : null,
              isBanned: false,
              wishlist: [],
            },
          };
        },
      },
    },
  },
});
