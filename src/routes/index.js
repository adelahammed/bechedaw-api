import { Router } from "express";
import { userRouter } from "../modules/identity/user.routes.js";
import { categoryRouter } from "../modules/category/category.routes.js";
import { listingRouter } from "../modules/listing/listing.routes.js";
import { sellerApplicationRouter } from "../modules/seller-application/seller-application.routes.js";
import { orderRouter } from "../modules/order/order.routes.js";
import { paymentRouter } from "../modules/payment/payment.routes.js";
import { reviewRouter } from "../modules/review/review.routes.js";
import { dashboardRouter } from "../modules/dashboard/dashboard.routes.js";
import { adminRouter } from "../modules/admin/admin.routes.js";
import { chatRouter } from "../modules/chat/chat.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

router.use("/users", userRouter);
router.use("/categories", categoryRouter);
router.use("/listings", listingRouter);
router.use("/seller-applications", sellerApplicationRouter);
router.use("/orders", orderRouter);
router.use("/payments", paymentRouter);
router.use("/reviews", reviewRouter);
router.use("/dashboard", dashboardRouter);
router.use("/admin", adminRouter);
router.use("/chats", chatRouter);

export default router;
