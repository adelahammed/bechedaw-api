import { sendError } from "../../lib/http-error.js";
import reviewService from "./review.service.js";

const create = async (req, res) => {
  const orderId =
    typeof req.body?.orderId === "string" ? req.body.orderId.trim() : "";
  const rating = Number(req.body?.rating);
  const comment =
    typeof req.body?.comment === "string" ? req.body.comment.trim() : "";

  if (
    !orderId ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    !comment
  ) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "orderId, integer rating (1-5), and comment are required."
    );
    return;
  }

  const user = res.locals.session?.user;
  const result = await reviewService.createReview({
    orderId,
    reviewer: { id: user.id, name: user.name },
    rating,
    comment,
  });

  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Order not found.");
    return;
  }
  if (result.status === "order_not_delivered") {
    sendError(
      res,
      409,
      "ORDER_NOT_DELIVERED",
      "You can only review delivered orders."
    );
    return;
  }
  if (result.status === "duplicate") {
    sendError(res, 409, "DUPLICATE_REVIEW", "Order has already been reviewed.");
    return;
  }

  res.status(201).json({ data: result.review });
};

const listMine = async (_req, res) => {
  const userId = res.locals.session?.user?.id;
  const reviews = await reviewService.listMyReviews(userId);
  res.json({ data: reviews });
};

const listBySeller = async (req, res) => {
  const reviews = await reviewService.listSellerReviews(req.params.sellerId);
  res.json({ data: reviews });
};

const listByListing = async (req, res) => {
  const reviews = await reviewService.listListingReviews(req.params.listingId);
  res.json({ data: reviews });
};

const listLatest = async (_req, res) => {
  const reviews = await reviewService.listLatestReviews(3);
  res.json({ data: reviews });
};

export default {
  create,
  listMine,
  listBySeller,
  listByListing,
  listLatest,
};
