import { sendError } from "../../lib/http-error.js";
import adminService from "./admin.service.js";

function parsePositiveInt(val, fallback, max) {
  if (val === undefined) return fallback;
  const num = Number.parseInt(String(val), 10);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return max ? Math.min(num, max) : num;
}

const listUsers = async (req, res) => {
  const users = await adminService.listUsers({
    q: typeof req.query.q === "string" ? req.query.q.trim() : undefined,
    role: typeof req.query.role === "string" ? req.query.role : undefined,
    sellerStatus:
      typeof req.query.sellerStatus === "string" ? req.query.sellerStatus : undefined,
  });
  res.json({ data: users });
};

const banUser = async (req, res) => {
  const isBanned = Boolean(req.body?.isBanned);
  const user = await adminService.setBanStatus(req.params.id, isBanned);
  if (!user) {
    sendError(res, 404, "NOT_FOUND", "User not found.");
    return;
  }
  res.json({ data: user });
};

const promoteUser = async (req, res) => {
  const user = await adminService.promoteToSeller(req.params.id);
  if (!user) {
    sendError(res, 404, "NOT_FOUND", "User not found.");
    return;
  }
  res.json({ data: user });
};

const updateSellerStatus = async (req, res) => {
  const sellerStatus = req.body?.sellerStatus;
  if (!["pending", "approved", "rejected"].includes(sellerStatus)) {
    sendError(res, 400, "VALIDATION_ERROR", "Invalid sellerStatus.");
    return;
  }
  const user = await adminService.setSellerStatus(req.params.id, sellerStatus);
  if (!user) {
    sendError(res, 404, "NOT_FOUND", "Seller not found.");
    return;
  }
  res.json({ data: user });
};

const getSellerDetails = async (req, res) => {
  const details = await adminService.getSellerDetails(req.params.id);
  if (!details) {
    sendError(res, 404, "NOT_FOUND", "Seller not found.");
    return;
  }
  res.json({ data: details });
};

const listApplications = async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const apps = await adminService.listSellerApplications(status);
  res.json({ data: apps });
};

const reviewApplication = async (req, res) => {
  const decision = req.body?.status;
  if (!["approved", "rejected"].includes(decision)) {
    sendError(res, 400, "VALIDATION_ERROR", "Status must be approved or rejected.");
    return;
  }
  const adminId = res.locals.session?.user?.id;
  const result = await adminService.reviewSellerApplication(
    req.params.id,
    decision,
    adminId
  );
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Application not found.");
    return;
  }
  res.json({ data: result.application });
};

const listListings = async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1);
  const pageSize = parsePositiveInt(req.query.pageSize, 12, 50);
  const result = await adminService.listListings(
    {
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      categoryId:
        typeof req.query.categoryId === "string" ? req.query.categoryId : undefined,
      condition:
        typeof req.query.condition === "string" ? req.query.condition : undefined,
      sort: typeof req.query.sort === "string" ? req.query.sort : "newest",
      q: typeof req.query.q === "string" ? req.query.q.trim() : undefined,
    },
    page,
    pageSize
  );
  const totalPages = Math.ceil(result.totalItems / pageSize);
  res.json({
    data: result.listings,
    pagination: { page, pageSize, totalItems: result.totalItems, totalPages, hasNext: page < totalPages },
  });
};

const updateListingStatus = async (req, res) => {
  const status = req.body?.status;
  if (!["approved", "rejected", "active", "pending"].includes(status)) {
    sendError(res, 400, "VALIDATION_ERROR", "Invalid listing status.");
    return;
  }
  const listing = await adminService.updateListingStatus(req.params.id, status);
  if (!listing) {
    sendError(res, 404, "NOT_FOUND", "Listing not found.");
    return;
  }
  res.json({ data: listing });
};

const featureListing = async (req, res) => {
  const isFeatured = Boolean(req.body?.isFeatured);
  const listing = await adminService.toggleFeatured(req.params.id, isFeatured);
  if (!listing) {
    sendError(res, 404, "NOT_FOUND", "Listing not found.");
    return;
  }
  res.json({ data: listing });
};

const deleteListing = async (req, res) => {
  const ok = await adminService.deleteListing(req.params.id);
  if (!ok) {
    sendError(res, 404, "NOT_FOUND", "Listing not found.");
    return;
  }
  res.json({ success: true });
};

const listOrders = async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1);
  const pageSize = parsePositiveInt(req.query.pageSize, 12, 50);
  const result = await adminService.listOrders(
    {
      q: typeof req.query.q === "string" ? req.query.q.trim() : undefined,
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      paymentStatus:
        typeof req.query.paymentStatus === "string" ? req.query.paymentStatus : undefined,
      dateFrom:
        typeof req.query.dateFrom === "string" ? req.query.dateFrom : undefined,
      dateTo: typeof req.query.dateTo === "string" ? req.query.dateTo : undefined,
    },
    page,
    pageSize
  );
  const totalPages = Math.ceil(result.totalItems / pageSize);
  res.json({
    data: result.orders,
    pagination: { page, pageSize, totalItems: result.totalItems, totalPages, hasNext: page < totalPages },
  });
};

const refundOrder = async (req, res) => {
  const order = await adminService.refundOrder(req.params.id);
  if (!order) {
    sendError(res, 404, "NOT_FOUND", "Order not found.");
    return;
  }
  res.json({ data: order });
};

const listTransactions = async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1);
  const pageSize = parsePositiveInt(req.query.pageSize, 12, 50);
  const result = await adminService.listTransactions(page, pageSize);
  const totalPages = Math.ceil(result.totalItems / pageSize);
  res.json({
    data: result.transactions,
    pagination: { page, pageSize, totalItems: result.totalItems, totalPages, hasNext: page < totalPages },
  });
};

const listReviews = async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1);
  const pageSize = parsePositiveInt(req.query.pageSize, 12, 50);
  const result = await adminService.listReviews(page, pageSize);
  const totalPages = Math.ceil(result.totalItems / pageSize);
  res.json({
    data: result.reviews,
    pagination: { page, pageSize, totalItems: result.totalItems, totalPages, hasNext: page < totalPages },
  });
};

const deleteReview = async (req, res) => {
  const ok = await adminService.deleteReview(req.params.id);
  if (!ok) {
    sendError(res, 404, "NOT_FOUND", "Review not found.");
    return;
  }
  res.json({ success: true });
};

export default {
  listUsers,
  banUser,
  promoteUser,
  updateSellerStatus,
  getSellerDetails,
  listApplications,
  reviewApplication,
  listListings,
  updateListingStatus,
  featureListing,
  deleteListing,
  listOrders,
  refundOrder,
  listTransactions,
  listReviews,
  deleteReview,
};
