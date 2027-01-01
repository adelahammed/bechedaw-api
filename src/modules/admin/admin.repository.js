import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

function escapeRegex(val) {
  return val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findUsers({ q, role, sellerStatus }) {
  const filter = {};
  if (role) filter.role = role;
  if (sellerStatus) filter.sellerStatus = sellerStatus;
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ name: regex }, { email: regex }];
  }
  return db.collection("user").find(filter).sort({ createdAt: -1 }).toArray();
}

function findUserById(userId) {
  if (!ObjectId.isValid(userId)) return Promise.resolve(null);
  return db.collection("user").findOne({ _id: new ObjectId(userId) });
}

function updateUser(userId, fields) {
  if (!ObjectId.isValid(userId)) return Promise.resolve(null);
  return db
    .collection("user")
    .findOneAndUpdate(
      { _id: new ObjectId(userId) },
      { $set: { ...fields, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
}

function findSellerApplications(status) {
  const filter = status ? { status } : {};
  return db
    .collection("sellerApplications")
    .aggregate([
      { $match: filter },
      { $sort: { createdAt: -1 } },
      {
        $addFields: {
          userObjId: {
            $cond: [
              { $eq: [{ $strLenCP: "$userId" }, 24] },
              { $toObjectId: "$userId" },
              null,
            ],
          },
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "userObjId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
    ])
    .toArray();
}

function findApplicationById(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return db.collection("sellerApplications").findOne({ _id: new ObjectId(id) });
}

function updateApplication(id, fields) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return db
    .collection("sellerApplications")
    .findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: fields },
      { returnDocument: "after" }
    );
}

function findSellerListings(sellerId) {
  return db
    .collection("listings")
    .find({ sellerId })
    .sort({ createdAt: -1 })
    .toArray();
}

function findSellerSales(sellerId) {
  return db
    .collection("orders")
    .find({ sellerId })
    .sort({ createdAt: -1 })
    .toArray();
}

function buildListingFilter({ status, q, categoryId, condition }) {
  const filter = {};
  if (status) filter.status = status;
  if (categoryId) filter.categoryId = categoryId;
  if (condition) filter.condition = condition;
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ title: regex }, { description: regex }, { location: regex }];
  }
  return filter;
}

function findListings(query, skip, limit) {
  const filter = buildListingFilter(query);
  let sort = { createdAt: -1 };
  if (query.sort === "price_asc") sort = { price: 1 };
  else if (query.sort === "price_desc") sort = { price: -1 };
  else if (query.sort === "popular") sort = { views: -1, createdAt: -1 };

  return db
    .collection("listings")
    .find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .toArray();
}

function countListings(query) {
  const filter = buildListingFilter(query);
  return db.collection("listings").countDocuments(filter);
}

function updateListing(id, fields) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return db
    .collection("listings")
    .findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...fields, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
}

function deleteListing(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return db.collection("listings").findOneAndDelete({ _id: new ObjectId(id) });
}

async function buildOrderFilter({ q, status, paymentStatus, dateFrom, dateTo }) {
  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setUTCHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  if (q) {
    const trimmed = q.trim();
    const orList = [];
    if (ObjectId.isValid(trimmed)) {
      orList.push({ _id: new ObjectId(trimmed) });
    }
    const regex = { $regex: escapeRegex(trimmed), $options: "i" };
    orList.push({ "listingSnapshot.title": regex });
    const matchedUsers = await db
      .collection("user")
      .find({ $or: [{ name: regex }, { email: regex }] })
      .project({ _id: 1 })
      .toArray();
    if (matchedUsers.length > 0) {
      const userIds = matchedUsers.map((u) => u._id.toHexString());
      orList.push({ buyerId: { $in: userIds } }, { sellerId: { $in: userIds } });
    }
    filter.$or = orList;
  }
  return filter;
}

async function findOrders(query, skip, limit) {
  const filter = await buildOrderFilter(query);
  return db
    .collection("orders")
    .aggregate([
      { $match: filter },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $addFields: {
          buyerObjId: {
            $cond: [
              { $eq: [{ $strLenCP: "$buyerId" }, 24] },
              { $toObjectId: "$buyerId" },
              null,
            ],
          },
          sellerObjId: {
            $cond: [
              { $eq: [{ $strLenCP: "$sellerId" }, 24] },
              { $toObjectId: "$sellerId" },
              null,
            ],
          },
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "buyerObjId",
          foreignField: "_id",
          as: "buyer",
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "sellerObjId",
          foreignField: "_id",
          as: "seller",
        },
      },
      { $unwind: { path: "$buyer", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$seller", preserveNullAndEmptyArrays: true } },
    ])
    .toArray();
}

async function countOrders(query) {
  const filter = await buildOrderFilter(query);
  return db.collection("orders").countDocuments(filter);
}

function updateOrder(id, fields) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return db
    .collection("orders")
    .findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...fields, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
}

function findTransactions(skip, limit) {
  return db
    .collection("payments")
    .aggregate([
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $addFields: {
          orderObjId: {
            $cond: [
              { $eq: [{ $strLenCP: "$orderId" }, 24] },
              { $toObjectId: "$orderId" },
              null,
            ],
          },
        },
      },
      {
        $lookup: {
          from: "orders",
          localField: "orderObjId",
          foreignField: "_id",
          as: "order",
        },
      },
      { $unwind: { path: "$order", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          buyerObjId: {
            $cond: [
              { $eq: [{ $strLenCP: { $ifNull: ["$order.buyerId", ""] } }, 24] },
              { $toObjectId: "$order.buyerId" },
              null,
            ],
          },
          sellerObjId: {
            $cond: [
              { $eq: [{ $strLenCP: { $ifNull: ["$order.sellerId", ""] } }, 24] },
              { $toObjectId: "$order.sellerId" },
              null,
            ],
          },
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "buyerObjId",
          foreignField: "_id",
          as: "buyer",
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "sellerObjId",
          foreignField: "_id",
          as: "seller",
        },
      },
      { $unwind: { path: "$buyer", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$seller", preserveNullAndEmptyArrays: true } },
    ])
    .toArray();
}

function countTransactions() {
  return db.collection("payments").countDocuments({});
}

function findReviews(skip, limit) {
  return db
    .collection("reviews")
    .find({})
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();
}

function countReviews() {
  return db.collection("reviews").countDocuments({});
}

function deleteReview(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return db.collection("reviews").findOneAndDelete({ _id: new ObjectId(id) });
}

export default {
  findUsers,
  findUserById,
  updateUser,
  findSellerApplications,
  findApplicationById,
  updateApplication,
  findSellerListings,
  findSellerSales,
  findListings,
  countListings,
  updateListing,
  deleteListing,
  findOrders,
  countOrders,
  updateOrder,
  findTransactions,
  countTransactions,
  findReviews,
  countReviews,
  deleteReview,
};
