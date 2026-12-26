import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import router from "./routes/index.js";

const app = express();

const allowedOrigins = (
  process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// Better Auth must be mounted before body parsers consume the request stream.
app.all("/api/auth/{*any}", toNodeHandler(auth));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use("/api/v1", router);

app.get("/", (_req, res) => {
  res.send("Bechedaw.com API is running");
});

export default app;
