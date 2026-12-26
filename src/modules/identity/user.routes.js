import { Router } from "express";
import { requireRole } from "../../middleware/require-role.js";
import userController from "./user.controller.js";

export const userRouter = Router();

userRouter.use(requireRole("user", "seller", "admin"));

userRouter.get("/me", userController.getMe);
userRouter.patch("/me", userController.updateMe);
userRouter.post("/me/wishlist/:listingId", userController.addWishlist);
userRouter.delete("/me/wishlist/:listingId", userController.removeWishlist);
