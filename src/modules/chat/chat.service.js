import { findRelevantContext } from "./chat.repository.js";
import { getGeminiClient } from "./gemini.js";

export async function askAssistant(message) {
  const client = getGeminiClient();
  if (!client) {
    return { status: "misconfigured" };
  }

  const context = await findRelevantContext(message);

  const listingLines =
    context.listings.length > 0
      ? context.listings
          .map(
            (item) =>
              `- [${item.title}](/listings/${item.id}) | Price: BDT ${item.price} | Condition: ${item.condition} | Location: ${item.location} | Category: ${item.categoryName}`
          )
          .join("\n")
      : "No matching approved listings found right now.";

  const faqLines = context.faqs
    .map((f) => `Q: ${f.q}\nA: ${f.a}`)
    .join("\n\n");

  const prompt = [
    "You are Bechedaw Assistant, the helpful AI shopping assistant for Bechedaw.com (a community marketplace for pre-owned goods).",
    "Rules:",
    "1. Recommend ONLY from the verified listings provided below. Include their markdown links `/listings/<id>` and exact prices.",
    "2. NEVER invent listings, prices, availability, or policies not listed below.",
    "3. If no exact match exists, say so honestly and mention the available categories or closest verified listings.",
    "4. Keep responses concise, friendly, and formatted in clean Markdown.",
    "",
    `Available Categories: ${context.categories.join(", ") || "Electronics, Furniture, Vehicles, Books, Fashion, Home Appliances"}`,
    "",
    `Verified Approved Listings:\n${listingLines}`,
    "",
    `Platform FAQs:\n${faqLines}`,
    "",
    `User Message:\n${message}`,
  ].join("\n");

  const response = await client.ai.models.generateContent({
    model: client.model,
    contents: prompt,
  });

  const text =
    response?.text ??
    "Sorry, I could not generate a response right now. Please try again.";

  return {
    status: "ok",
    reply: text,
    listings: context.listings.slice(0, 3),
  };
}
