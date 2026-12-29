import "dotenv/config";

export const env = {
  port: Number(process.env.PORT ?? 5000),
  mongodbUri: process.env.MONGODB_URI ?? "",
  betterAuthSecret: process.env.BETTER_AUTH_SECRET ?? "",
  betterAuthUrl: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  clientHostUrl: process.env.CLIENT_HOST_URL ?? "http://localhost:3000",
  serverHostUrl: process.env.SERVER_HOST_URL ?? "http://localhost:5000",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_AI_MODEL ?? "gemini-3.5-flash-lite",
};
