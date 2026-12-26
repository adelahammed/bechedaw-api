import { Router } from "express";
import { userRouter } from "../modules/identity/user.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

router.use("/users", userRouter);

export default router;
