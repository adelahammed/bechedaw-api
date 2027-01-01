import { sendError } from "../../lib/http-error.js";
import { LISTING_CONDITIONS } from "./listing.model.js";
import listingService from "./listing.service.js";

function parsePositiveInt(val, fallback, max) {
  if (val === undefined) return fallback;
  const num = Number.parseInt(String(val), 10);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return max ? Math.min(num, max) : num;
}

const listPublic = async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1);
  const pageSize = parsePositiveInt(req.query.pageSize, 12, 50);

  const minPrice =
    req.query.minPrice !== undefined && req.query.minPrice !== ""
      ? Number(req.query.minPrice)
      : undefined;
  const maxPrice =
    req.query.maxPrice !== undefined && req.query.maxPrice !== ""
      ? Number(req.query.maxPrice)
      : undefined;

  const query = {
    q: typeof req.query.q === "string" ? req.query.q.trim() : undefined,
    categoryId:
      typeof req.query.categoryId === "string" && req.query.categoryId.trim()
        ? req.query.categoryId.trim()
        : undefined,
    condition:
      typeof req.query.condition === "string" &&
      LISTING_CONDITIONS.includes(req.query.condition)
        ? req.query.condition
        : undefined,
    location:
      typeof req.query.location === "string" ? req.query.location.trim() : undefined,
    minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    sort: typeof req.query.sort === "string" ? req.query.sort : "newest",
    page,
    pageSize,
  };

  const result = await listingService.searchPublic(query);
  const totalPages = Math.ceil(result.totalItems / pageSize);

  res.json({
    data: result.listings,
    pagination: {
      page,
      pageSize,
      totalItems: result.totalItems,
      totalPages,
      hasNext: page < totalPages,
    },
  });
};

const listFeatured = async (_req, res) => {
  const listings = await listingService.listFeatured();
  res.json({ data: listings });
};

const getOne = async (req, res) => {
  const listing = await listingService.getPublicById(req.params.id);
  if (!listing) {
    sendError(res, 404, "NOT_FOUND", "Listing not found.");
    return;
  }
  res.json({ data: listing });
};

const listMine = async (req, res) => {
  const sellerId = res.locals.session?.user?.id;
  const page = parsePositiveInt(req.query.page, 1);
  const pageSize = parsePositiveInt(req.query.pageSize, 12, 50);
  const result = await listingService.listSellerListings(sellerId, page, pageSize);
  const totalPages = Math.ceil(result.totalItems / pageSize);
  res.json({
    data: result.listings,
    pagination: {
      page,
      pageSize,
      totalItems: result.totalItems,
      totalPages,
      hasNext: page < totalPages,
    },
  });
};

const getMineById = async (req, res) => {
  const sellerId = res.locals.session?.user?.id;
  const listing = await listingService.getSellerListingById(req.params.id, sellerId);
  if (!listing) {
    sendError(res, 404, "NOT_FOUND", "Listing not found.");
    return;
  }
  res.json({ data: listing });
};

const create = async (req, res) => {
  const body = req.body ?? {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const categoryId = typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  const condition = typeof body.condition === "string" ? body.condition : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const price = Number(body.price);
  const quantity =
    body.quantity === undefined ? 1 : Number(body.quantity);
  const images = Array.isArray(body.images)
    ? body.images.filter((img) => typeof img === "string" && img.trim().length > 0)
    : [];

  if (
    !title ||
    !description ||
    !categoryId ||
    !LISTING_CONDITIONS.includes(condition) ||
    !location ||
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    images.length === 0
  ) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Valid title, description, category, condition, location, positive price, quantity >= 1, and at least one image are required."
    );
    return;
  }

  const sellerId = res.locals.session?.user?.id;
  const result = await listingService.createListing(
    { title, description, categoryId, condition, location, price, quantity, images },
    sellerId
  );

  if (result.status === "invalid_category") {
    sendError(res, 400, "VALIDATION_ERROR", "Selected category is invalid.");
    return;
  }

  res.status(201).json({ data: result.listing });
};

const update = async (req, res) => {
  const sellerId = res.locals.session?.user?.id;
  const result = await listingService.updateListing(
    req.params.id,
    sellerId,
    req.body ?? {}
  );
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Listing not found.");
    return;
  }
  if (result.status === "invalid_category") {
    sendError(res, 400, "VALIDATION_ERROR", "Selected category is invalid.");
    return;
  }
  res.json({ data: result.listing });
};

const remove = async (req, res) => {
  const sellerId = res.locals.session?.user?.id;
  const result = await listingService.deleteListing(req.params.id, sellerId);
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Listing not found.");
    return;
  }
  res.json({ success: true });
};

export default {
  listPublic,
  listFeatured,
  getOne,
  listMine,
  getMineById,
  create,
  update,
  remove,
};
