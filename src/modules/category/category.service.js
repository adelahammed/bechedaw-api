import { ObjectId } from "mongodb";
import categoryRepository from "./category.repository.js";

function toPublicCategory(cat) {
  return {
    id: cat._id.toHexString(),
    name: cat.name,
    description: cat.description ?? "",
    image: cat.image ?? "",
    isActive: Boolean(cat.isActive),
    createdAt: cat.createdAt,
  };
}

async function listCategories(activeOnly = true) {
  const rows = await categoryRepository.findAll(activeOnly);
  return rows.map(toPublicCategory);
}

async function createCategory(input) {
  const existing = await categoryRepository.findByName(input.name);
  if (existing) {
    return { status: "duplicate" };
  }
  const doc = {
    _id: new ObjectId(),
    name: input.name,
    description: input.description ?? "",
    image: input.image ?? "",
    isActive: input.isActive !== false,
    createdAt: new Date(),
  };
  await categoryRepository.insert(doc);
  return { status: "created", category: toPublicCategory(doc) };
}

async function updateCategory(id, input) {
  const fields = {};
  if (typeof input.name === "string" && input.name.trim()) {
    fields.name = input.name.trim();
  }
  if (typeof input.description === "string") {
    fields.description = input.description.trim();
  }
  if (typeof input.image === "string") {
    fields.image = input.image.trim();
  }
  if (typeof input.isActive === "boolean") {
    fields.isActive = input.isActive;
  }
  if (Object.keys(fields).length === 0) {
    return { status: "empty" };
  }
  const updated = await categoryRepository.updateById(id, fields);
  if (!updated) return { status: "not_found" };
  return { status: "updated", category: toPublicCategory(updated) };
}

async function deleteCategory(id) {
  const existing = await categoryRepository.findById(id);
  if (!existing) return { status: "not_found" };
  const attachedCount = await categoryRepository.countListingsByCategory(id);
  if (attachedCount > 0) {
    return { status: "has_listings", count: attachedCount };
  }
  await categoryRepository.deleteById(id);
  return { status: "deleted" };
}

export default {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
