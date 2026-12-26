import { sendError } from "../../lib/http-error.js";
import categoryService from "./category.service.js";

const listPublic = async (_req, res) => {
  const categories = await categoryService.listCategories(true);
  res.json({ data: categories });
};

const listAll = async (_req, res) => {
  const categories = await categoryService.listCategories(false);
  res.json({ data: categories });
};

const create = async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name) {
    sendError(res, 400, "VALIDATION_ERROR", "Category name is required.");
    return;
  }
  const result = await categoryService.createCategory({
    name,
    description: typeof req.body?.description === "string" ? req.body.description.trim() : "",
    image: typeof req.body?.image === "string" ? req.body.image.trim() : "",
    isActive: typeof req.body?.isActive === "boolean" ? req.body.isActive : true,
  });
  if (result.status === "duplicate") {
    sendError(res, 409, "DUPLICATE_CATEGORY", "Category already exists.");
    return;
  }
  res.status(201).json({ data: result.category });
};

const update = async (req, res) => {
  const result = await categoryService.updateCategory(req.params.id, req.body ?? {});
  if (result.status === "empty") {
    sendError(res, 400, "VALIDATION_ERROR", "Provide at least one field to update.");
    return;
  }
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Category not found.");
    return;
  }
  res.json({ data: result.category });
};

const remove = async (req, res) => {
  const result = await categoryService.deleteCategory(req.params.id);
  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Category not found.");
    return;
  }
  if (result.status === "has_listings") {
    sendError(
      res,
      409,
      "CATEGORY_IN_USE",
      "Cannot delete category with existing listings."
    );
    return;
  }
  res.json({ success: true });
};

export default {
  listPublic,
  listAll,
  create,
  update,
  remove,
};
