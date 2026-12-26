import { sendError } from "../../lib/http-error.js";
import { askAssistant } from "./chat.service.js";

const postMessage = async (req, res) => {
  const message =
    typeof req.body?.message === "string" ? req.body.message.trim() : "";

  if (!message) {
    sendError(res, 400, "VALIDATION_ERROR", "Message is required.");
    return;
  }

  if (message.length > 1500) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Message must be 1500 characters or fewer."
    );
    return;
  }

  try {
    const result = await askAssistant(message);
    if (result.status === "misconfigured") {
      sendError(
        res,
        503,
        "AI_UNAVAILABLE",
        "Bechedaw Assistant is not configured yet."
      );
      return;
    }

    res.json({
      message: result.reply,
      listings: result.listings,
    });
  } catch (error) {
    console.error("Assistant error:", error);
    sendError(
      res,
      502,
      "UPSTREAM_ERROR",
      "The assistant is temporarily unavailable. Please try again."
    );
  }
};

export default {
  postMessage,
};
