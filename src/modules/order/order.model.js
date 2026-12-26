import { db } from "../../config/db.js";

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export const PAYMENT_STATUSES = ["unpaid", "paid", "failed", "refunded"];

export const orderCollection = db.collection("orders");
