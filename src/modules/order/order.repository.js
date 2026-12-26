import { ObjectId } from "mongodb";
import { orderCollection } from "./order.model.js";
import { db } from "../../config/db.js";

function findById(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return orderCollection.findOne({ _id: new ObjectId(id) });
}

function findByIdempotencyKey(buyerId, idempotencyKey) {
  if (!idempotencyKey) return Promise.resolve(null);
  return orderCollection.findOne({ buyerId, idempotencyKey });
}

function findPage(filter, skip, limit) {
  return orderCollection
    .find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();
}

function count(filter) {
  return orderCollection.countDocuments(filter);
}

async function insert(doc) {
  await orderCollection.insertOne(doc);
  return doc;
}

function updateById(id, fields) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return orderCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

async function hasReview(orderId) {
  const countReviews = await db
    .collection("reviews")
    .countDocuments({ orderId });
  return countReviews > 0;
}

export default {
  findById,
  findByIdempotencyKey,
  findPage,
  count,
  insert,
  updateById,
  hasReview,
};
