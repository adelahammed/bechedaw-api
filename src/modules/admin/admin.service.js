import adminRepository from "./admin.repository.js";
import userService from "../identity/user.service.js";
import listingService from "../listing/listing.service.js";
import orderService from "../order/order.service.js";
import reviewService from "../review/review.service.js";

async function listUsers(query) {
  const rows = await adminRepository.findUsers(query);
  return rows.map(userService.toPublicProfile);
}

async function setBanStatus(userId, isBanned) {
  const updated = await adminRepository.updateUser(userId, { isBanned });
  return userService.toPublicProfile(updated);
}

async function promoteToSeller(userId) {
  const updated = await adminRepository.updateUser(userId, {
    role: "seller",
    sellerStatus: "approved",
  });
  return userService.toPublicProfile(updated);
}

async function setSellerStatus(userId, sellerStatus) {
  const updated = await adminRepository.updateUser(userId, { sellerStatus });
  return userService.toPublicProfile(updated);
}

async function getSellerDetails(sellerId) {
  const seller = await adminRepository.findUserById(sellerId);
  if (!seller) return null;
  const [listings, sales] = await Promise.all([
    adminRepository.findSellerListings(sellerId),
    adminRepository.findSellerSales(sellerId),
  ]);
  return {
    seller: userService.toPublicProfile(seller),
    listings: listings.map((row) => listingService.toPublicListing(row)),
    sales: sales.map(orderService.toPublicOrder),
  };
}

async function listSellerApplications(status) {
  const rows = await adminRepository.findSellerApplications(status);
  return rows.map((row) => ({
    id: row._id.toHexString(),
    userId: row.userId,
    userName: row.user?.name ?? "",
    userEmail: row.user?.email ?? "",
    businessName: row.businessName,
    businessDescription: row.businessDescription,
    nidOrDocument: row.nidOrDocument,
    status: row.status,
    reviewedBy: row.reviewedBy ?? null,
    reviewedAt: row.reviewedAt ?? null,
    createdAt: row.createdAt,
  }));
}

async function reviewSellerApplication(id, decision, adminId) {
  const existing = await adminRepository.findApplicationById(id);
  if (!existing) return { status: "not_found" };

  const updated = await adminRepository.updateApplication(id, {
    status: decision,
    reviewedBy: adminId,
    reviewedAt: new Date(),
  });

  if (decision === "approved") {
    await adminRepository.updateUser(existing.userId, {
      role: "seller",
      sellerStatus: "approved",
      businessName: existing.businessName,
      businessDescription: existing.businessDescription,
    });
  } else if (decision === "rejected") {
    await adminRepository.updateUser(existing.userId, {
      sellerStatus: "rejected",
    });
  }

  return { status: "updated", application: updated };
}

async function listListings(query, page, pageSize) {
  const skip = (page - 1) * pageSize;
  const [rows, totalItems] = await Promise.all([
    adminRepository.findListings(query, skip, pageSize),
    adminRepository.countListings(query),
  ]);
  return {
    listings: rows.map((row) => listingService.toPublicListing(row)),
    totalItems,
  };
}

async function updateListingStatus(id, status) {
  const updated = await adminRepository.updateListing(id, { status });
  return updated ? listingService.toPublicListing(updated) : null;
}

async function toggleFeatured(id, isFeatured) {
  const updated = await adminRepository.updateListing(id, { isFeatured });
  return updated ? listingService.toPublicListing(updated) : null;
}

async function deleteListing(id) {
  const deleted = await adminRepository.deleteListing(id);
  return Boolean(deleted);
}

async function listOrders(query, page, pageSize) {
  const skip = (page - 1) * pageSize;
  const [rows, totalItems] = await Promise.all([
    adminRepository.findOrders(query, skip, pageSize),
    adminRepository.countOrders(query),
  ]);
  return {
    orders: rows.map((row) => ({
      ...orderService.toPublicOrder(row),
      buyerName: row.buyer?.name ?? "Unknown",
      buyerEmail: row.buyer?.email ?? "",
      sellerName: row.seller?.businessName || row.seller?.name || "Unknown",
      sellerEmail: row.seller?.email ?? "",
    })),
    totalItems,
  };
}

async function refundOrder(id) {
  const updated = await adminRepository.updateOrder(id, {
    status: "refunded",
    paymentStatus: "refunded",
  });
  return updated ? orderService.toPublicOrder(updated) : null;
}

async function listTransactions(page, pageSize) {
  const skip = (page - 1) * pageSize;
  const [rows, totalItems] = await Promise.all([
    adminRepository.findTransactions(skip, pageSize),
    adminRepository.countTransactions(),
  ]);
  return {
    transactions: rows.map((row) => ({
      id: row._id.toHexString(),
      orderId: row.orderId,
      transactionId: row.transactionId,
      amount: row.amount,
      method: row.method,
      status: row.status,
      buyerName: row.buyer?.name ?? "Unknown",
      buyerEmail: row.buyer?.email ?? "",
      buyerRole: row.buyer?.role ?? "user",
      sellerName: row.seller?.businessName || row.seller?.name || "Unknown",
      sellerEmail: row.seller?.email ?? "",
      createdAt: row.createdAt,
    })),
    totalItems,
  };
}

async function listReviews(page, pageSize) {
  const skip = (page - 1) * pageSize;
  const [rows, totalItems] = await Promise.all([
    adminRepository.findReviews(skip, pageSize),
    adminRepository.countReviews(),
  ]);
  return { reviews: rows.map(reviewService.toPublicReview), totalItems };
}

async function deleteReview(id) {
  const deleted = await adminRepository.deleteReview(id);
  return Boolean(deleted);
}

export default {
  listUsers,
  setBanStatus,
  promoteToSeller,
  setSellerStatus,
  getSellerDetails,
  listSellerApplications,
  reviewSellerApplication,
  listListings,
  updateListingStatus,
  toggleFeatured,
  deleteListing,
  listOrders,
  refundOrder,
  listTransactions,
  listReviews,
  deleteReview,
};
