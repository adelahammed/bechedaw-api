import { Router } from "express";
import { requireApprovedSeller, requireRole } from "../../middleware/require-role.js";
import dashboardController from "./dashboard.controller.js";

export const dashboardRouter = Router();

dashboardRouter.get("/user", requireRole("user", "seller", "admin"), dashboardController.getUser);
dashboardRouter.get(
  "/seller",
  requireRole("seller", "admin"),
  requireApprovedSeller,
  dashboardController.getSeller
);
dashboardRouter.get("/admin", requireRole("admin"), dashboardController.getAdmin);
