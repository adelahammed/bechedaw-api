import { Router } from "express";
import { requireRole } from "../../middleware/require-role.js";
import categoryController from "./category.controller.js";

export const categoryRouter = Router();

categoryRouter.get("/", categoryController.listPublic);
categoryRouter.get("/all", requireRole("admin"), categoryController.listAll);
categoryRouter.post("/", requireRole("admin"), categoryController.create);
categoryRouter.patch("/:id", requireRole("admin"), categoryController.update);
categoryRouter.delete("/:id", requireRole("admin"), categoryController.remove);
