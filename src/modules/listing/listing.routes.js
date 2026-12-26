import { Router } from "express";
import { requireApprovedSeller, requireRole } from "../../middleware/require-role.js";
import listingController from "./listing.controller.js";

export const listingRouter = Router();

listingRouter.get("/", listingController.listPublic);
listingRouter.get("/featured", listingController.listFeatured);
listingRouter.get(
  "/mine",
  requireRole("seller", "admin"),
  requireApprovedSeller,
  listingController.listMine
);
listingRouter.get(
  "/mine/:id",
  requireRole("seller", "admin"),
  requireApprovedSeller,
  listingController.getMineById
);
listingRouter.get("/:id", listingController.getOne);

listingRouter.post(
  "/",
  requireRole("seller", "admin"),
  requireApprovedSeller,
  listingController.create
);
listingRouter.patch(
  "/:id",
  requireRole("seller", "admin"),
  requireApprovedSeller,
  listingController.update
);
listingRouter.delete(
  "/:id",
  requireRole("seller", "admin"),
  requireApprovedSeller,
  listingController.remove
);
