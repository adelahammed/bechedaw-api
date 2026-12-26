import { ObjectId } from "mongodb";
import sellerApplicationRepository from "./seller-application.repository.js";

function toPublicApplication(app) {
  if (!app) return null;
  return {
    id: app._id.toHexString(),
    userId: app.userId,
    businessName: app.businessName,
    businessDescription: app.businessDescription,
    nidOrDocument: app.nidOrDocument,
    status: app.status,
    reviewedBy: app.reviewedBy ?? null,
    reviewedAt: app.reviewedAt ?? null,
    createdAt: app.createdAt,
  };
}

async function getMyApplication(userId) {
  const existing = await sellerApplicationRepository.findLatestByUserId(userId);
  return toPublicApplication(existing);
}

async function submitApplication(userId, input) {
  const existing = await sellerApplicationRepository.findLatestByUserId(userId);
  if (existing && existing.status === "pending") {
    return { status: "already_pending" };
  }
  const doc = {
    _id: new ObjectId(),
    userId,
    businessName: input.businessName,
    businessDescription: input.businessDescription,
    nidOrDocument: input.nidOrDocument,
    status: "pending",
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date(),
  };
  await sellerApplicationRepository.insert(doc);
  return { status: "created", application: toPublicApplication(doc) };
}

export default {
  toPublicApplication,
  getMyApplication,
  submitApplication,
};
