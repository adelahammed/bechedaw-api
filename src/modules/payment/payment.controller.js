import { sendError } from "../../lib/http-error.js";
import paymentService from "./payment.service.js";

const init = async (req, res) => {
  const orderId =
    typeof req.body?.orderId === "string" ? req.body.orderId.trim() : "";
  if (!orderId) {
    sendError(res, 400, "VALIDATION_ERROR", "orderId is required.");
    return;
  }

  const user = res.locals.session?.user;
  const result = await paymentService.initStripeCheckout(orderId, {
    id: user.id,
    email: user.email,
  });

  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Order not found.");
    return;
  }
  if (result.status === "not_payable") {
    sendError(res, 409, "ORDER_NOT_PAYABLE", "Order cannot be paid.");
    return;
  }
  if (result.status === "misconfigured") {
    sendError(res, 503, "PAYMENT_UNAVAILABLE", "Stripe is not configured.");
    return;
  }

  res.json({ success: true, url: result.url });
};

const verify = async (req, res) => {
  const sessionId =
    typeof req.body?.sessionId === "string"
      ? req.body.sessionId.trim()
      : typeof req.query?.session_id === "string"
        ? req.query.session_id.trim()
        : "";

  if (!sessionId) {
    sendError(res, 400, "VALIDATION_ERROR", "sessionId is required.");
    return;
  }

  const buyerId = res.locals.session?.user?.id;
  const result = await paymentService.verifyStripeSession(sessionId, buyerId);

  if (result.status === "misconfigured") {
    sendError(res, 503, "PAYMENT_UNAVAILABLE", "Stripe is not configured.");
    return;
  }
  if (result.status === "unpaid" || result.status === "invalid") {
    sendError(res, 400, "PAYMENT_NOT_VERIFIED", "Payment could not be verified.");
    return;
  }
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Order not found.");
    return;
  }

  res.json({ success: true, status: result.status, orderId: result.orderId });
};

export default {
  init,
  verify,
};
