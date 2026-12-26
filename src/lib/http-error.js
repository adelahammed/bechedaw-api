import { randomUUID } from "node:crypto";

export function sendError(res, status, code, message) {
  res.status(status).json({
    error: {
      code,
      message,
      requestId: `req_${randomUUID()}`,
    },
  });
}
