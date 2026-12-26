import dashboardRepository from "./dashboard.repository.js";
import orderService from "../order/order.service.js";
import reviewService from "../review/review.service.js";

async function getUserDashboard(userId) {
  const stats = await dashboardRepository.getUserStats(userId);
  return {
    totalOrders: stats.totalOrders,
    totalSpent: stats.totalSpent,
    wishlistCount: stats.wishlistCount,
    recentOrders: stats.recentOrders.map(orderService.toPublicOrder),
    recentReviews: stats.recentReviews.map(reviewService.toPublicReview),
  };
}

async function getSellerDashboard(sellerId) {
  const stats = await dashboardRepository.getSellerStats(sellerId);
  return {
    ...stats,
    recentOrders: stats.recentOrders.map(orderService.toPublicOrder),
  };
}

function getAdminDashboard() {
  return dashboardRepository.getAdminStats();
}

export default {
  getUserDashboard,
  getSellerDashboard,
  getAdminDashboard,
};
