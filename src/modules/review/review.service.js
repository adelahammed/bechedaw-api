import { ObjectId } from "mongodb";
import reviewRepository from "./review.repository.js";
import orderRepository from "../order/order.repository.js";

function toPublicReview(review) {
  return {
    id: review._id.toHexString(),
    orderId: review.orderId,
    reviewerId: review.reviewerId,
    reviewerName: review.reviewerName ?? "Buyer",
    sellerId: review.sellerId,
    listingId: review.listingId,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
  };
}

async function createReview({ orderId, reviewer, rating, comment }) {
  const order = await orderRepository.findById(orderId);
  if (!order || order.buyerId !== reviewer.id) {
    return { status: "not_found" };
  }
  if (order.status !== "delivered") {
    return { status: "order_not_delivered" };
  }

  const existing = await reviewRepository.findByOrderId(orderId);
  if (existing) {
    return { status: "duplicate" };
  }

  const doc = {
    _id: new ObjectId(),
    orderId,
    reviewerId: reviewer.id,
    reviewerName: reviewer.name,
    sellerId: order.sellerId,
    listingId: order.listingId,
    rating,
    comment,
    createdAt: new Date(),
  };

  try {
    await reviewRepository.insert(doc);
    return { status: "created", review: toPublicReview(doc) };
  } catch (err) {
    if (err?.code === 11000) {
      return { status: "duplicate" };
    }
    throw err;
  }
}

async function listMyReviews(reviewerId) {
  const rows = await reviewRepository.findByReviewer(reviewerId);
  return rows.map(toPublicReview);
}

async function listSellerReviews(sellerId) {
  const rows = await reviewRepository.findBySeller(sellerId);
  return rows.map(toPublicReview);
}

async function listListingReviews(listingId) {
  const rows = await reviewRepository.findByListing(listingId);
  return rows.map(toPublicReview);
}

async function listLatestReviews(limit = 3) {
  const rows = await reviewRepository.findLatest(limit);
  return rows.map(toPublicReview);
}

export default {
  toPublicReview,
  createReview,
  listMyReviews,
  listSellerReviews,
  listListingReviews,
  listLatestReviews,
};
