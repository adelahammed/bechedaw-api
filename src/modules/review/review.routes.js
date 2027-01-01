import { Router } from "express";
import { requireRole } from "../../middleware/require-role.js";
import reviewController from "./review.controller.js";

export const reviewRouter = Router();

reviewRouter.get("/latest", reviewController.listLatest);
reviewRouter.get("/seller/:sellerId", reviewController.listBySeller);
reviewRouter.get("/listing/:listingId", reviewController.listByListing);
reviewRouter.get("/mine", requireRole("user", "seller"), reviewController.listMine);
reviewRouter.post("/", requireRole("user", "seller"), reviewController.create);
