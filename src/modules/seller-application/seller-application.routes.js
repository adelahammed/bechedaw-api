import { Router } from "express";
import { requireRole } from "../../middleware/require-role.js";
import sellerApplicationController from "./seller-application.controller.js";

export const sellerApplicationRouter = Router();

sellerApplicationRouter.use(requireRole("user", "seller"));

sellerApplicationRouter.get("/me", sellerApplicationController.getMine);
sellerApplicationRouter.post("/", sellerApplicationController.submit);
