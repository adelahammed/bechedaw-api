import { Router } from "express";
import { userRouter } from "../modules/identity/user.routes.js";
import { categoryRouter } from "../modules/category/category.routes.js";
import { listingRouter } from "../modules/listing/listing.routes.js";
import { sellerApplicationRouter } from "../modules/seller-application/seller-application.routes.js";
import { orderRouter } from "../modules/order/order.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

router.use("/users", userRouter);
router.use("/categories", categoryRouter);
router.use("/listings", listingRouter);
router.use("/seller-applications", sellerApplicationRouter);
router.use("/orders", orderRouter);

export default router;
