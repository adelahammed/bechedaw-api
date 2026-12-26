import { db } from "../../config/db.js";
import listingService from "../listing/listing.service.js";

const FAQS = [
  {
    q: "How do I become a seller?",
    a: "Register with 'I want to Sell' or visit Become a Seller in your buyer dashboard. Once an admin approves your application, you can create listings.",
  },
  {
    q: "How do payments work?",
    a: "All payments are processed securely online through Stripe Checkout. Your order is confirmed once payment is verified.",
  },
  {
    q: "When can I leave a review?",
    a: "You can submit one rating and review per order after the seller ships the item and you mark the order as delivered.",
  },
  {
    q: "Why is my listing pending?",
    a: "Every new listing is reviewed by an admin before appearing on the public marketplace to keep Bechedaw.com safe and trustworthy.",
  },
];

function extractSearchParams(message) {
  const lower = message.toLowerCase();
  const maxPriceMatch = lower.match(/(?:under|below|max|less than|within)\s*(?:bdt|tk|৳)?\s*(\d[\d,]*)/i);
  const maxPrice = maxPriceMatch
    ? Number(maxPriceMatch[1].replace(/,/g, ""))
    : undefined;

  const conditions = ["like-new", "refurbished", "used", "new"];
  const condition = conditions.find((c) => lower.includes(c));

  const locationMatch = lower.match(/\bin\s+([a-z\s]{2,25})(?:\?|$|\.|,)/i);
  const location = locationMatch ? locationMatch[1].trim() : undefined;

  const stopWords = new Set([
    "i", "need", "want", "looking", "for", "a", "an", "the", "under", "below",
    "max", "less", "than", "within", "bdt", "tk", "in", "find", "me", "show",
    "any", "buy", "sell", "price", "is", "are", "how", "do", "can", "to",
    "used", "new", "like-new", "refurbished", "good", "cheap", "best",
  ]);
  const words = lower
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w) && !/^\d+$/.test(w));

  return {
    q: words.slice(0, 3).join(" ") || undefined,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    condition,
    location,
  };
}

export async function findRelevantContext(message) {
  const params = extractSearchParams(message);
  const [searchResult, categories] = await Promise.all([
    listingService.searchPublic({
      ...params,
      sort: "newest",
      page: 1,
      pageSize: 6,
    }),
    db
      .collection("categories")
      .find({ isActive: true })
      .project({ name: 1, description: 1 })
      .toArray(),
  ]);

  let listings = searchResult.listings;
  if (listings.length === 0 && (params.q || params.location || params.maxPrice)) {
    const fallback = await listingService.searchPublic({
      sort: "newest",
      page: 1,
      pageSize: 4,
    });
    listings = fallback.listings;
  }

  return {
    listings,
    categories: categories.map((c) => c.name),
    faqs: FAQS,
  };
}
