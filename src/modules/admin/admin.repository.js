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

function findListings({ status, q }, skip, limit) {
  const filter = {};
  if (status) filter.status = status;
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ title: regex }, { description: regex }];
  }
  return db
    .collection("listings")
    .find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();
}

function countListings({ status, q }) {
  const filter = {};
  if (status) filter.status = status;
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ title: regex }, { description: regex }];
  }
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

function findOrders({ status, paymentStatus }, skip, limit) {
  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  return db
    .collection("orders")
    .find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();
}

function countOrders({ status, paymentStatus }) {
  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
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
    .find({})
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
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
  updateUser,
  findSellerApplications,
  findApplicationById,
  updateApplication,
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
