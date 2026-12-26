import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

async function getUserStats(userId) {
  const [orderAgg, recentOrders, recentReviews, userDoc] = await Promise.all([
    db
      .collection("orders")
      .aggregate([
        { $match: { buyerId: userId } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalSpent: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
      ])
      .toArray(),
    db
      .collection("orders")
      .find({ buyerId: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray(),
    db
      .collection("reviews")
      .find({ reviewerId: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray(),
    ObjectId.isValid(userId)
      ? db
          .collection("user")
          .findOne({ _id: new ObjectId(userId) }, { projection: { wishlist: 1 } })
      : null,
  ]);

  return {
    totalOrders: orderAgg[0]?.totalOrders ?? 0,
    totalSpent: orderAgg[0]?.totalSpent ?? 0,
    wishlistCount: Array.isArray(userDoc?.wishlist) ? userDoc.wishlist.length : 0,
    recentOrders,
    recentReviews,
  };
}

async function getSellerStats(sellerId) {
  const [listingAgg, orderAgg, recentOrders, monthlyRevenue] = await Promise.all([
    db
      .collection("listings")
      .aggregate([
        { $match: { sellerId } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        { $match: { sellerId } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
            pendingShipments: {
              $sum: {
                $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0],
              },
            },
          },
        },
      ])
      .toArray(),
    db
      .collection("orders")
      .find({ sellerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        { $match: { sellerId, paymentStatus: "paid" } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            revenue: { $sum: "$amount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 6 },
        { $project: { _id: 0, month: "$_id", revenue: 1, orders: 1 } },
      ])
      .toArray(),
  ]);

  const listingsByStatus = {
    pending: 0,
    approved: 0,
    active: 0,
    sold: 0,
    rejected: 0,
  };
  for (const row of listingAgg) {
    if (row._id in listingsByStatus) {
      listingsByStatus[row._id] = row.count;
    }
  }

  return {
    listings: {
      total: Object.values(listingsByStatus).reduce((a, b) => a + b, 0),
      active: listingsByStatus.approved + listingsByStatus.active,
      pending: listingsByStatus.pending,
      sold: listingsByStatus.sold,
    },
    totalOrders: orderAgg[0]?.totalOrders ?? 0,
    totalRevenue: orderAgg[0]?.totalRevenue ?? 0,
    pendingShipments: orderAgg[0]?.pendingShipments ?? 0,
    recentOrders,
    monthlyRevenue,
  };
}

async function getAdminStats() {
  const [
    userAgg,
    listingAgg,
    orderAgg,
    monthlyOrders,
    monthlyListings,
    popularCategories,
    sellerAppAgg,
  ] = await Promise.all([
    db
      .collection("user")
      .aggregate([
        {
          $group: {
            _id: { role: "$role", sellerStatus: "$sellerStatus" },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    db
      .collection("listings")
      .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
      ])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            orders: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 6 },
        { $project: { _id: 0, month: "$_id", orders: 1, revenue: 1 } },
      ])
      .toArray(),
    db
      .collection("listings")
      .aggregate([
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            listings: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 6 },
        { $project: { _id: 0, month: "$_id", listings: 1 } },
      ])
      .toArray(),
    db
      .collection("listings")
      .aggregate([
        {
          $group: {
            _id: "$categoryId",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $addFields: {
            catObjId: {
              $cond: [
                { $eq: [{ $strLenCP: "$_id" }, 24] },
                { $toObjectId: "$_id" },
                null,
              ],
            },
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "catObjId",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            categoryId: "$_id",
            name: { $ifNull: ["$category.name", "Uncategorized"] },
            count: 1,
          },
        },
      ])
      .toArray(),
    db
      .collection("sellerApplications")
      .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
      .toArray(),
  ]);

  let totalUsers = 0;
  let pendingSellers = 0;
  let approvedSellers = 0;
  for (const row of userAgg) {
    totalUsers += row.count;
    if (row._id?.role === "seller") {
      if (row._id.sellerStatus === "approved") approvedSellers += row.count;
      else if (row._id.sellerStatus === "pending") pendingSellers += row.count;
    }
  }

  const listingsByStatus = {
    pending: 0,
    approved: 0,
    active: 0,
    sold: 0,
    rejected: 0,
  };
  for (const row of listingAgg) {
    if (row._id in listingsByStatus) {
      listingsByStatus[row._id] = row.count;
    }
  }

  const applicationsByStatus = { pending: 0, approved: 0, rejected: 0 };
  for (const row of sellerAppAgg) {
    if (row._id in applicationsByStatus) {
      applicationsByStatus[row._id] = row.count;
    }
  }

  return {
    totalUsers,
    sellers: {
      total: pendingSellers + approvedSellers,
      pending: pendingSellers,
      approved: approvedSellers,
    },
    listings: {
      total: Object.values(listingsByStatus).reduce((a, b) => a + b, 0),
      active: listingsByStatus.approved + listingsByStatus.active,
      pending: listingsByStatus.pending,
      sold: listingsByStatus.sold,
    },
    totalOrders: orderAgg[0]?.totalOrders ?? 0,
    totalRevenue: orderAgg[0]?.totalRevenue ?? 0,
    monthlyOrders,
    monthlyListings,
    popularCategories,
    applicationsByStatus,
  };
}

export default {
  getUserStats,
  getSellerStats,
  getAdminStats,
};
