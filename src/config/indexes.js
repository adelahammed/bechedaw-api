import { db } from "./db.js";

export async function ensureIndexes() {
  await Promise.all([
    db.collection("payments").createIndex({ transactionId: 1 }, { unique: true }),
    db.collection("reviews").createIndex({ orderId: 1 }, { unique: true }),
    db
      .collection("listings")
      .createIndex({ title: "text", description: "text", location: "text" }),
    db.collection("listings").createIndex({ status: 1, categoryId: 1, price: 1 }),
    db.collection("orders").createIndex({ buyerId: 1, createdAt: -1 }),
    db.collection("orders").createIndex({ sellerId: 1, createdAt: -1 }),
  ]);
}
