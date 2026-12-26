import { sellerApplicationCollection } from "./seller-application.model.js";

function findLatestByUserId(userId) {
  return sellerApplicationCollection.findOne(
    { userId },
    { sort: { createdAt: -1 } }
  );
}

async function insert(doc) {
  await sellerApplicationCollection.insertOne(doc);
  return doc;
}

export default {
  findLatestByUserId,
  insert,
};
