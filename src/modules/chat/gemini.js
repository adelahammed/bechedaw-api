import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";

export function getGeminiClient() {
  if (!env.geminiApiKey) return null;
  return {
    ai: new GoogleGenAI({ apiKey: env.geminiApiKey }),
    model: env.geminiModel || "gemini-3.5-flash-lite",
  };
}
