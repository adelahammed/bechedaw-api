import { randomUUID } from "node:crypto";

/**
 * Sends the standardized API error envelope:
 * `{ error: { code, message, requestId } }`.
 */
export function sendError(res, status, code, message) {
  res.status(status).json({
    error: {
      code,
      message,
      requestId: `req_${randomUUID()}`,
    },
  });
}
