import { ObjectId } from "mongodb";
import { listingCollection } from "./listing.model.js";
import { db } from "../../config/db.js";

function findPage(filter, sort, skip, limit) {
  return listingCollection
    .find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .toArray();
}

function count(filter) {
  return listingCollection.countDocuments(filter);
}

function findFeatured(limit = 8) {
  return listingCollection
    .find({ status: { $in: ["approved", "active"] }, isFeatured: true })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
}

function findById(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return listingCollection.findOne({ _id: new ObjectId(id) });
}

function incrementViews(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return listingCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $inc: { views: 1 } },
    { returnDocument: "after" }
  );
}

async function insert(doc) {
  await listingCollection.insertOne(doc);
  return doc;
}

function updateById(id, fields) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return listingCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

function deleteById(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return listingCollection.findOneAndDelete({ _id: new ObjectId(id) });
}

async function getSellerSummary(sellerId) {
  if (!ObjectId.isValid(sellerId)) return null;
  const user = await db
    .collection("user")
    .findOne(
      { _id: new ObjectId(sellerId) },
      { projection: { name: 1, image: 1, businessName: 1, sellerStatus: 1 } }
    );
  const stats = await db
    .collection("reviews")
    .aggregate([
      { $match: { sellerId } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ])
    .toArray();
  return {
    id: sellerId,
    name: user?.businessName || user?.name || "Verified Seller",
    image: user?.image ?? null,
    verified: user?.sellerStatus === "approved",
    avgRating: stats[0]?.avgRating ? Math.round(stats[0].avgRating * 10) / 10 : 0,
    reviewCount: stats[0]?.reviewCount ?? 0,
  };
}

function hasConfirmedOrders(listingId) {
  return db
    .collection("orders")
    .countDocuments({
      listingId,
      status: { $in: ["confirmed", "shipped", "delivered"] },
    });
}

export default {
  findPage,
  count,
  findFeatured,
  findById,
  incrementViews,
  insert,
  updateById,
  deleteById,
  getSellerSummary,
  hasConfirmedOrders,
};
