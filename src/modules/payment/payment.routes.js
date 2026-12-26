import { Router } from "express";
import { requireRole } from "../../middleware/require-role.js";
import paymentController from "./payment.controller.js";

export const paymentRouter = Router();

paymentRouter.post("/init", requireRole("user", "seller"), paymentController.init);
paymentRouter.post("/verify", requireRole("user", "seller"), paymentController.verify);
