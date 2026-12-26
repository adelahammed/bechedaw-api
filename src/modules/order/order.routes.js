import { Router } from "express";
import { requireApprovedSeller, requireRole } from "../../middleware/require-role.js";
import orderController from "./order.controller.js";

export const orderRouter = Router();

orderRouter.post("/", requireRole("user", "seller"), orderController.create);
orderRouter.get("/my-purchases", requireRole("user", "seller"), orderController.listMyPurchases);
orderRouter.get(
  "/my-sales",
  requireRole("seller", "admin"),
  requireApprovedSeller,
  orderController.listMySales
);
orderRouter.get("/:id", requireRole("user", "seller", "admin"), orderController.getOne);
orderRouter.patch(
  "/:id/ship",
  requireRole("seller", "admin"),
  requireApprovedSeller,
  orderController.ship
);
orderRouter.patch("/:id/deliver", requireRole("user", "seller", "admin"), orderController.deliver);
orderRouter.patch("/:id/cancel", requireRole("user", "seller"), orderController.cancel);
