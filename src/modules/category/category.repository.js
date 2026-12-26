import { ObjectId } from "mongodb";
import { categoryCollection } from "./category.model.js";
import { db } from "../../config/db.js";

function findAll(activeOnly = true) {
  const filter = activeOnly ? { isActive: true } : {};
  return categoryCollection.find(filter).sort({ name: 1 }).toArray();
}

function findById(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return categoryCollection.findOne({ _id: new ObjectId(id) });
}

function findByName(name) {
  return categoryCollection.findOne({
    name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
  });
}

async function insert(doc) {
  await categoryCollection.insertOne(doc);
  return doc;
}

function updateById(id, fields) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return categoryCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: fields },
    { returnDocument: "after" }
  );
}

function countListingsByCategory(categoryId) {
  return db.collection("listings").countDocuments({ categoryId });
}

function deleteById(id) {
  if (!ObjectId.isValid(id)) return Promise.resolve(null);
  return categoryCollection.findOneAndDelete({ _id: new ObjectId(id) });
}

export default {
  findAll,
  findById,
  findByName,
  insert,
  updateById,
  countListingsByCategory,
  deleteById,
};
