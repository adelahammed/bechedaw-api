import { reviewCollection } from "./review.model.js";

function findByOrderId(orderId) {
  return reviewCollection.findOne({ orderId });
}

function findByReviewer(reviewerId) {
  return reviewCollection.find({ reviewerId }).sort({ createdAt: -1 }).toArray();
}

function findBySeller(sellerId) {
  return reviewCollection.find({ sellerId }).sort({ createdAt: -1 }).toArray();
}

function findByListing(listingId) {
  return reviewCollection.find({ listingId }).sort({ createdAt: -1 }).toArray();
}

async function insert(doc) {
  await reviewCollection.insertOne(doc);
  return doc;
}

export default {
  findByOrderId,
  findByReviewer,
  findBySeller,
  findByListing,
  insert,
};
