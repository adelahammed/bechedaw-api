import { paymentCollection } from "./payment.model.js";

function findByTransactionId(transactionId) {
  return paymentCollection.findOne({ transactionId });
}

function findByOrderId(orderId) {
  return paymentCollection.findOne({ orderId });
}

function findPage(filter, skip, limit) {
  return paymentCollection
    .find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();
}

function count(filter) {
  return paymentCollection.countDocuments(filter);
}

export default {
  findByTransactionId,
  findByOrderId,
  findPage,
  count,
};
