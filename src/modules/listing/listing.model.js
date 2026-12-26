import { db } from "../../config/db.js";

export const LISTING_CONDITIONS = ["new", "like-new", "used", "refurbished"];
export const LISTING_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "sold",
  "active",
];

export const listingCollection = db.collection("listings");
