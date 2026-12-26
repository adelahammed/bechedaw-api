# Bechedaw.com — API Server (Express + MongoDB)

Backend REST API for **Bechedaw.com**, a community buy-and-sell marketplace for pre-owned goods.

## Key Features
- **Modular Express 5 Architecture** (`routes` -> `controller` -> `service` -> `repository` -> `model`).
- **Better Auth + MongoDB Adapter + JWT Plugin** with JWKS verification via `jose`.
- **Stripe Checkout** with transactional payment verification (`session.withTransaction`).
- **MongoDB Aggregation Pipelines** for User, Seller, and Admin dashboard analytics.
- **Google Gemini AI Assistant** (`@google/genai`) grounded in approved MongoDB listings.

## NPM Packages Used
- `express`, `cors`, `dotenv`
- `mongodb`
- `better-auth`, `@better-auth/mongo-adapter`, `jose`
- `stripe`
- `@google/genai`

## Running Locally
```bash
npm install
npm run dev
```
