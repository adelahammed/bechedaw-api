import { Router } from "express";
import { userRouter } from "../modules/identity/user.routes.js";
import { categoryRouter } from "../modules/category/category.routes.js";
import { listingRouter } from "../modules/listing/listing.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

router.use("/users", userRouter);
router.use("/categories", categoryRouter);
router.use("/listings", listingRouter);

export default router;
