import { ObjectId } from "mongodb";
import orderRepository from "./order.repository.js";
import listingRepository from "../listing/listing.repository.js";

function toPublicOrder(order) {
  return {
    id: order._id.toHexString(),
    buyerId: order.buyerId,
    sellerId: order.sellerId,
    listingId: order.listingId,
    listingSnapshot: order.listingSnapshot ?? null,
    amount: order.amount,
    status: order.status,
    paymentStatus: order.paymentStatus,
    shippingAddress: order.shippingAddress,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

async function createOrder({ buyerId, listingId, shippingAddress, idempotencyKey }) {
  if (idempotencyKey) {
    const existing = await orderRepository.findByIdempotencyKey(
      buyerId,
      idempotencyKey
    );
    if (existing) {
      return { status: "replayed", order: toPublicOrder(existing) };
    }
  }

  const listing = await listingRepository.findById(listingId);
  const availableQty =
    typeof listing?.quantity === "number" ? listing.quantity : 1;
  if (
    !listing ||
    !["approved", "active"].includes(listing.status) ||
    availableQty < 1
  ) {
    return { status: "listing_unavailable" };
  }

  if (listing.sellerId === buyerId) {
    return { status: "own_listing" };
  }

  const now = new Date();
  const doc = {
    _id: new ObjectId(),
    buyerId,
    sellerId: listing.sellerId,
    listingId: listing._id.toHexString(),
    listingSnapshot: {
      title: listing.title,
      image: listing.images?.[0] ?? "",
      price: listing.price,
      condition: listing.condition,
    },
    amount: listing.price,
    status: "pending",
    paymentStatus: "unpaid",
    shippingAddress,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    createdAt: now,
    updatedAt: now,
  };

  await orderRepository.insert(doc);
  return { status: "created", order: toPublicOrder(doc) };
}

async function listMyPurchases(buyerId, page, pageSize) {
  const skip = (page - 1) * pageSize;
  const filter = { buyerId };
  const [rows, totalItems] = await Promise.all([
    orderRepository.findPage(filter, skip, pageSize),
    orderRepository.count(filter),
  ]);
  return { orders: rows.map(toPublicOrder), totalItems };
}

async function listMySales(sellerId, page, pageSize) {
  const skip = (page - 1) * pageSize;
  const filter = { sellerId };
  const [rows, totalItems] = await Promise.all([
    orderRepository.findPage(filter, skip, pageSize),
    orderRepository.count(filter),
  ]);
  return { orders: rows.map(toPublicOrder), totalItems };
}

async function getOrderById(orderId, viewer) {
  const order = await orderRepository.findById(orderId);
  if (!order) return null;
  if (
    viewer.role !== "admin" &&
    order.buyerId !== viewer.id &&
    order.sellerId !== viewer.id
  ) {
    return null;
  }
  const [reviewed, parties] = await Promise.all([
    orderRepository.hasReview(orderId),
    orderRepository.findPartyDetails(order.buyerId, order.sellerId),
  ]);
  return {
    ...toPublicOrder(order),
    hasReview: reviewed,
    buyer: parties.buyer,
    seller: parties.seller,
  };
}

async function markShipped(orderId, sellerId) {
  const order = await orderRepository.findById(orderId);
  if (!order || order.sellerId !== sellerId) return { status: "not_found" };
  if (order.paymentStatus !== "paid" || order.status !== "confirmed") {
    return { status: "invalid_state" };
  }
  const updated = await orderRepository.updateById(orderId, { status: "shipped" });
  return { status: "updated", order: toPublicOrder(updated) };
}

async function markDelivered(orderId, actor) {
  const order = await orderRepository.findById(orderId);
  if (!order) return { status: "not_found" };
  if (actor.role !== "admin" && order.buyerId !== actor.id && order.sellerId !== actor.id) {
    return { status: "not_found" };
  }
  if (order.status !== "shipped") {
    return { status: "invalid_state" };
  }
  const updated = await orderRepository.updateById(orderId, { status: "delivered" });
  return { status: "updated", order: toPublicOrder(updated) };
}

async function cancelOrder(orderId, buyerId) {
  const order = await orderRepository.findById(orderId);
  if (!order || order.buyerId !== buyerId) return { status: "not_found" };
  if (order.paymentStatus === "paid" || order.status !== "pending") {
    return { status: "invalid_state" };
  }
  const updated = await orderRepository.updateById(orderId, { status: "cancelled" });
  return { status: "updated", order: toPublicOrder(updated) };
}

export default {
  toPublicOrder,
  createOrder,
  listMyPurchases,
  listMySales,
  getOrderById,
  markShipped,
  markDelivered,
  cancelOrder,
};
