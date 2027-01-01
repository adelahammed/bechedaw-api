import { ObjectId } from "mongodb";
import listingRepository from "./listing.repository.js";
import categoryRepository from "../category/category.repository.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toPublicListing(doc, categoryMap = null) {
  const category = categoryMap?.get(doc.categoryId);
  return {
    id: doc._id.toHexString(),
    title: doc.title,
    description: doc.description,
    images: Array.isArray(doc.images) ? doc.images : [],
    price: doc.price,
    quantity: typeof doc.quantity === "number" ? doc.quantity : 1,
    categoryId: doc.categoryId,
    categoryName: category?.name ?? doc.categoryName ?? "",
    condition: doc.condition,
    location: doc.location,
    sellerId: doc.sellerId,
    status: doc.status,
    isFeatured: Boolean(doc.isFeatured),
    views: Number(doc.views ?? 0),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function getCategoryMap() {
  const cats = await categoryRepository.findAll(false);
  return new Map(cats.map((c) => [c._id.toHexString(), c]));
}

async function searchPublic(query) {
  const filter = { status: { $in: ["approved", "active"] } };

  if (query.q) {
    const regex = { $regex: escapeRegex(query.q), $options: "i" };
    filter.$or = [{ title: regex }, { description: regex }];
  }
  if (query.categoryId) {
    filter.categoryId = query.categoryId;
  }
  if (query.condition) {
    filter.condition = query.condition;
  }
  if (query.location) {
    filter.location = { $regex: escapeRegex(query.location), $options: "i" };
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }

  let sort = { createdAt: -1 };
  if (query.sort === "price_asc") sort = { price: 1 };
  else if (query.sort === "price_desc") sort = { price: -1 };
  else if (query.sort === "popular") sort = { views: -1, createdAt: -1 };

  const skip = (query.page - 1) * query.pageSize;
  const [rows, totalItems, categoryMap] = await Promise.all([
    listingRepository.findPage(filter, sort, skip, query.pageSize),
    listingRepository.count(filter),
    getCategoryMap(),
  ]);

  return {
    listings: rows.map((row) => toPublicListing(row, categoryMap)),
    totalItems,
  };
}

async function listFeatured() {
  const [rows, categoryMap] = await Promise.all([
    listingRepository.findFeatured(8),
    getCategoryMap(),
  ]);
  return rows.map((row) => toPublicListing(row, categoryMap));
}

async function getPublicById(id) {
  const existing = await listingRepository.findById(id);
  if (!existing || !["approved", "active", "sold"].includes(existing.status)) {
    return null;
  }
  const updated = (await listingRepository.incrementViews(id)) ?? existing;
  const [categoryMap, seller] = await Promise.all([
    getCategoryMap(),
    listingRepository.getSellerSummary(updated.sellerId),
  ]);
  return {
    ...toPublicListing(updated, categoryMap),
    seller,
  };
}

async function listSellerListings(sellerId, page, pageSize) {
  const skip = (page - 1) * pageSize;
  const filter = { sellerId };
  const [rows, totalItems, categoryMap] = await Promise.all([
    listingRepository.findPage(filter, { createdAt: -1 }, skip, pageSize),
    listingRepository.count(filter),
    getCategoryMap(),
  ]);
  return {
    listings: rows.map((row) => toPublicListing(row, categoryMap)),
    totalItems,
  };
}

async function getSellerListingById(id, sellerId) {
  const existing = await listingRepository.findById(id);
  if (!existing || existing.sellerId !== sellerId) return null;
  const categoryMap = await getCategoryMap();
  return toPublicListing(existing, categoryMap);
}

async function createListing(input, sellerId) {
  const category = await categoryRepository.findById(input.categoryId);
  if (!category || !category.isActive) {
    return { status: "invalid_category" };
  }
  const now = new Date();
  const doc = {
    _id: new ObjectId(),
    title: input.title,
    description: input.description,
    images: input.images,
    price: input.price,
    quantity: input.quantity ?? 1,
    categoryId: input.categoryId,
    condition: input.condition,
    location: input.location,
    sellerId,
    status: "pending",
    isFeatured: false,
    views: 0,
    createdAt: now,
    updatedAt: now,
  };
  await listingRepository.insert(doc);
  const categoryMap = await getCategoryMap();
  return { status: "created", listing: toPublicListing(doc, categoryMap) };
}

async function updateListing(id, sellerId, input) {
  const existing = await listingRepository.findById(id);
  if (!existing || existing.sellerId !== sellerId) {
    return { status: "not_found" };
  }
  const activeOrders = await listingRepository.hasConfirmedOrders(id);
  const fields = {};
  if (typeof input.title === "string" && input.title.trim()) {
    fields.title = input.title.trim();
  }
  if (typeof input.description === "string" && input.description.trim()) {
    fields.description = input.description.trim();
  }
  if (typeof input.location === "string" && input.location.trim()) {
    fields.location = input.location.trim();
  }
  if (Array.isArray(input.images) && input.images.length > 0) {
    fields.images = input.images;
  }
  if (!activeOrders) {
    if (typeof input.price === "number" && input.price > 0) {
      fields.price = input.price;
    }
    if (typeof input.quantity === "number" && Number.isInteger(input.quantity) && input.quantity >= 1) {
      fields.quantity = input.quantity;
    }
    if (typeof input.categoryId === "string" && input.categoryId) {
      const cat = await categoryRepository.findById(input.categoryId);
      if (!cat) return { status: "invalid_category" };
      fields.categoryId = input.categoryId;
    }
    if (typeof input.condition === "string") {
      fields.condition = input.condition;
    }
  }
  const updated = await listingRepository.updateById(id, fields);
  const categoryMap = await getCategoryMap();
  return { status: "updated", listing: toPublicListing(updated, categoryMap) };
}

async function deleteListing(id, sellerId) {
  const existing = await listingRepository.findById(id);
  if (!existing || existing.sellerId !== sellerId) {
    return { status: "not_found" };
  }
  await listingRepository.deleteById(id);
  return { status: "deleted" };
}

export default {
  toPublicListing,
  searchPublic,
  listFeatured,
  getPublicById,
  listSellerListings,
  getSellerListingById,
  createListing,
  updateListing,
  deleteListing,
};
