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

async function findPartyDetails(buyerId, sellerId) {
  const [buyer, seller] = await Promise.all([
    ObjectId.isValid(buyerId)
      ? db
          .collection("user")
          .findOne(
            { _id: new ObjectId(buyerId) },
            { projection: { name: 1, email: 1, phone: 1, address: 1, image: 1 } }
          )
      : null,
    ObjectId.isValid(sellerId)
      ? db
          .collection("user")
          .findOne(
            { _id: new ObjectId(sellerId) },
            {
              projection: {
                name: 1,
                email: 1,
                phone: 1,
                address: 1,
                businessName: 1,
                image: 1,
              },
            }
          )
      : null,
  ]);
  return {
    buyer: buyer
      ? {
          id: buyer._id.toHexString(),
          name: buyer.name,
          email: buyer.email,
          phone: buyer.phone ?? "",
          address: buyer.address ?? "",
          image: buyer.image ?? null,
        }
      : null,
    seller: seller
      ? {
          id: seller._id.toHexString(),
          name: seller.businessName || seller.name,
          ownerName: seller.name,
          email: seller.email,
          phone: seller.phone ?? "",
          address: seller.address ?? "",
          image: seller.image ?? null,
        }
      : null,
  };
}

export default {
  findById,
  findByIdempotencyKey,
  findPage,
  count,
  insert,
  updateById,
  hasReview,
  findPartyDetails,
};
