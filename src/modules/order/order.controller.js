import { sendError } from "../../lib/http-error.js";
import orderService from "./order.service.js";

function parsePositiveInt(val, fallback, max) {
  if (val === undefined) return fallback;
  const num = Number.parseInt(String(val), 10);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return max ? Math.min(num, max) : num;
}

const create = async (req, res) => {
  const buyerId = res.locals.session?.user?.id;
  const listingId =
    typeof req.body?.listingId === "string" ? req.body.listingId.trim() : "";
  const shippingAddress =
    typeof req.body?.shippingAddress === "string"
      ? req.body.shippingAddress.trim()
      : "";
  const idempotencyKey = req.get("Idempotency-Key") ?? null;

  if (!listingId || !shippingAddress) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "listingId and shippingAddress are required."
    );
    return;
  }

  const result = await orderService.createOrder({
    buyerId,
    listingId,
    shippingAddress,
    idempotencyKey,
  });

  if (result.status === "listing_unavailable") {
    sendError(res, 409, "LISTING_UNAVAILABLE", "Listing is not available.");
    return;
  }
  if (result.status === "own_listing") {
    sendError(res, 400, "OWN_LISTING", "You cannot buy your own listing.");
    return;
  }
  if (result.status === "replayed") {
    res.setHeader("Idempotency-Replayed", "true");
    res.status(201).json({ data: result.order });
    return;
  }

  res.status(201).json({ data: result.order });
};

const listMyPurchases = async (req, res) => {
  const buyerId = res.locals.session?.user?.id;
  const page = parsePositiveInt(req.query.page, 1);
  const pageSize = parsePositiveInt(req.query.pageSize, 10, 50);
  const result = await orderService.listMyPurchases(buyerId, page, pageSize);
  const totalPages = Math.ceil(result.totalItems / pageSize);
  res.json({
    data: result.orders,
    pagination: { page, pageSize, totalItems: result.totalItems, totalPages, hasNext: page < totalPages },
  });
};

const listMySales = async (req, res) => {
  const sellerId = res.locals.session?.user?.id;
  const page = parsePositiveInt(req.query.page, 1);
  const pageSize = parsePositiveInt(req.query.pageSize, 10, 50);
  const result = await orderService.listMySales(sellerId, page, pageSize);
  const totalPages = Math.ceil(result.totalItems / pageSize);
  res.json({
    data: result.orders,
    pagination: { page, pageSize, totalItems: result.totalItems, totalPages, hasNext: page < totalPages },
  });
};

const getOne = async (req, res) => {
  const viewer = res.locals.session?.user;
  const order = await orderService.getOrderById(req.params.id, viewer);
  if (!order) {
    sendError(res, 404, "NOT_FOUND", "Order not found.");
    return;
  }
  res.json({ data: order });
};

const ship = async (req, res) => {
  const sellerId = res.locals.session?.user?.id;
  const result = await orderService.markShipped(req.params.id, sellerId);
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Order not found.");
    return;
  }
  if (result.status === "invalid_state") {
    sendError(res, 409, "INVALID_ORDER_STATE", "Only paid confirmed orders can be shipped.");
    return;
  }
  res.json({ data: result.order });
};

const deliver = async (req, res) => {
  const actor = res.locals.session?.user;
  const result = await orderService.markDelivered(req.params.id, actor);
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Order not found.");
    return;
  }
  if (result.status === "invalid_state") {
    sendError(res, 409, "INVALID_ORDER_STATE", "Only shipped orders can be marked delivered.");
    return;
  }
  res.json({ data: result.order });
};

const cancel = async (req, res) => {
  const buyerId = res.locals.session?.user?.id;
  const result = await orderService.cancelOrder(req.params.id, buyerId);
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Order not found.");
    return;
  }
  if (result.status === "invalid_state") {
    sendError(res, 409, "INVALID_ORDER_STATE", "Only unpaid pending orders can be cancelled.");
    return;
  }
  res.json({ data: result.order });
};

export default {
  create,
  listMyPurchases,
  listMySales,
  getOne,
  ship,
  deliver,
  cancel,
};
