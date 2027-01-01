import { Router } from "express";
import { requireRole } from "../../middleware/require-role.js";
import adminController from "./admin.controller.js";

export const adminRouter = Router();

adminRouter.use(requireRole("admin"));

adminRouter.get("/users", adminController.listUsers);
adminRouter.patch("/users/:id/ban", adminController.banUser);
adminRouter.patch("/users/:id/promote", adminController.promoteUser);
adminRouter.patch("/sellers/:id/status", adminController.updateSellerStatus);
adminRouter.get("/sellers/:id/details", adminController.getSellerDetails);

adminRouter.get("/seller-applications", adminController.listApplications);
adminRouter.patch("/seller-applications/:id", adminController.reviewApplication);

adminRouter.get("/listings", adminController.listListings);
adminRouter.patch("/listings/:id/status", adminController.updateListingStatus);
adminRouter.patch("/listings/:id/feature", adminController.featureListing);
adminRouter.delete("/listings/:id", adminController.deleteListing);

adminRouter.get("/orders", adminController.listOrders);
adminRouter.patch("/orders/:id/refund", adminController.refundOrder);

adminRouter.get("/transactions", adminController.listTransactions);

adminRouter.get("/reviews", adminController.listReviews);
adminRouter.delete("/reviews/:id", adminController.deleteReview);
