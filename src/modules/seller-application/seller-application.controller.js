import { sendError } from "../../lib/http-error.js";
import sellerApplicationService from "./seller-application.service.js";

const getMine = async (_req, res) => {
  const userId = res.locals.session?.user?.id;
  const application = await sellerApplicationService.getMyApplication(userId);
  res.json({ data: application });
};

const submit = async (req, res) => {
  const user = res.locals.session?.user;
  if (user.role === "seller" && user.sellerStatus === "approved") {
    sendError(res, 409, "ALREADY_SELLER", "You are already an approved seller.");
    return;
  }

  const businessName =
    typeof req.body?.businessName === "string" ? req.body.businessName.trim() : "";
  const businessDescription =
    typeof req.body?.businessDescription === "string"
      ? req.body.businessDescription.trim()
      : "";
  const nidOrDocument =
    typeof req.body?.nidOrDocument === "string" ? req.body.nidOrDocument.trim() : "";

  if (!businessName || !businessDescription || !nidOrDocument) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "businessName, businessDescription, and nidOrDocument are required."
    );
    return;
  }

  const result = await sellerApplicationService.submitApplication(user.id, {
    businessName,
    businessDescription,
    nidOrDocument,
  });

  if (result.status === "already_pending") {
    sendError(
      res,
      409,
      "APPLICATION_PENDING",
      "You already have a pending seller application."
    );
    return;
  }

  res.status(201).json({ data: result.application });
};

export default {
  getMine,
  submit,
};
