import { ObjectId } from "mongodb";
import { userCollection } from "./user.model.js";

function findById(userId) {
  if (!ObjectId.isValid(userId)) return Promise.resolve(null);
  return userCollection.findOne({ _id: new ObjectId(userId) });
}

function updateProfile(userId, fields) {
  if (!ObjectId.isValid(userId)) return Promise.resolve(null);
  return userCollection.findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

function addToWishlist(userId, listingId) {
  if (!ObjectId.isValid(userId)) return Promise.resolve(null);
  return userCollection.findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $addToSet: { wishlist: listingId }, $set: { updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

function removeFromWishlist(userId, listingId) {
  if (!ObjectId.isValid(userId)) return Promise.resolve(null);
  return userCollection.findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $pull: { wishlist: listingId }, $set: { updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export default {
  findById,
  updateProfile,
  addToWishlist,
  removeFromWishlist,
};
