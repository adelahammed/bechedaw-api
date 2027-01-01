import Stripe from "stripe";
import { ObjectId } from "mongodb";
import { client } from "../../config/db.js";
import orderRepository from "../order/order.repository.js";
import { orderCollection } from "../order/order.model.js";
import { listingCollection } from "../listing/listing.model.js";
import paymentRepository from "./payment.repository.js";
import { paymentCollection } from "./payment.model.js";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}

async function initStripeCheckout(orderId, buyer) {
  const order = await orderRepository.findById(orderId);
  if (!order) return { status: "not_found" };
  if (order.buyerId !== buyer.id) return { status: "not_found" };
  if (order.status === "cancelled" || order.paymentStatus === "paid") {
    return { status: "not_payable", orderStatus: order.status, paymentStatus: order.paymentStatus };
  }

  const existingPayment = await paymentRepository.findByOrderId(orderId);
  if (existingPayment && existingPayment.status === "paid") {
    return { status: "not_payable", orderStatus: order.status, paymentStatus: "paid" };
  }

  const stripe = getStripe();
  if (!stripe) return { status: "misconfigured" };

  const clientUrl = (process.env.CLIENT_HOST_URL ?? "http://localhost:3000").replace(/\/+$/, "");

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: buyer.email,
    line_items: [
      {
        price_data: {
          currency: "bdt",
          product_data: {
            name: order.listingSnapshot?.title ?? "Bechedaw Marketplace Item",
          },
          unit_amount: Math.round(Number(order.amount) * 100),
        },
        quantity: 1,
      },
    ],
    metadata: {
      orderId,
      buyerId: buyer.id,
      listingId: order.listingId,
    },
    success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&orderId=${orderId}`,
    cancel_url: `${clientUrl}/payment/cancel?orderId=${orderId}`,
  });

  return { status: "ready", url: session.url };
}

async function verifyStripeSession(sessionId, buyerId) {
  const stripe = getStripe();
  if (!stripe) return { status: "misconfigured" };

  const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);
  if (!checkoutSession || checkoutSession.payment_status !== "paid") {
    return { status: "unpaid" };
  }

  const orderId = checkoutSession.metadata?.orderId;
  if (!orderId || !ObjectId.isValid(orderId)) {
    return { status: "invalid" };
  }

  const order = await orderRepository.findById(orderId);
  if (!order || (buyerId && order.buyerId !== buyerId)) {
    return { status: "not_found" };
  }

  const transactionId =
    typeof checkoutSession.payment_intent === "string"
      ? checkoutSession.payment_intent
      : checkoutSession.id;

  if (order.paymentStatus === "paid") {
    return { status: "already_paid", orderId };
  }

  const existing = await paymentRepository.findByTransactionId(transactionId);
  if (existing) {
    return { status: "already_paid", orderId };
  }

  const dbSession = client.startSession();
  try {
    await dbSession.withTransaction(async () => {
      const now = new Date();
      await paymentCollection.insertOne(
        {
          _id: new ObjectId(),
          orderId,
          transactionId,
          amount: order.amount,
          method: "STRIPE",
          status: "paid",
          gatewayResponse: {
            checkoutSessionId: checkoutSession.id,
            paymentIntent: transactionId,
            paymentStatus: checkoutSession.payment_status,
          },
          createdAt: now,
        },
        { session: dbSession }
      );

      const updatedOrder = await orderCollection.updateOne(
        { _id: new ObjectId(orderId), paymentStatus: { $ne: "paid" } },
        {
          $set: {
            paymentStatus: "paid",
            status: "confirmed",
            updatedAt: now,
          },
        },
        { session: dbSession }
      );

      if (updatedOrder.modifiedCount !== 1) {
        throw new Error("ORDER_ALREADY_PAID");
      }

      if (ObjectId.isValid(order.listingId)) {
        const listingDoc = await listingCollection.findOne(
          { _id: new ObjectId(order.listingId) },
          { session: dbSession }
        );
        if (listingDoc) {
          const currentQty =
            typeof listingDoc.quantity === "number" ? listingDoc.quantity : 1;
          const nextQty = Math.max(0, currentQty - 1);
          await listingCollection.updateOne(
            { _id: new ObjectId(order.listingId) },
            {
              $set: {
                quantity: nextQty,
                ...(nextQty === 0 ? { status: "sold" } : {}),
                updatedAt: now,
              },
            },
            { session: dbSession }
          );
        }
      }
    });

    return { status: "confirmed", orderId };
  } catch (err) {
    if (err?.code === 11000 || err?.message === "ORDER_ALREADY_PAID") {
      return { status: "already_paid", orderId };
    }
    throw err;
  } finally {
    await dbSession.endSession();
  }
}

export default {
  initStripeCheckout,
  verifyStripeSession,
};
