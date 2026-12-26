import { sendError } from "../../lib/http-error.js";
import userService from "./user.service.js";

const getMe = async (_req, res) => {
  const userId = res.locals.session?.user?.id;
  const profile = await userService.getProfile(userId);
  if (!profile) {
    sendError(res, 404, "NOT_FOUND", "User not found.");
    return;
  }
  res.json({ data: profile });
};

const updateMe = async (req, res) => {
  const user = res.locals.session?.user;
  const profile = await userService.updateProfile(user.id, req.body ?? {}, user.role);
  if (!profile) {
    sendError(res, 404, "NOT_FOUND", "User not found.");
    return;
  }
  res.json({ data: profile });
};

const addWishlist = async (req, res) => {
  const userId = res.locals.session?.user?.id;
  const { listingId } = req.params;
  if (!listingId) {
    sendError(res, 400, "VALIDATION_ERROR", "listingId is required.");
    return;
  }
  const profile = await userService.toggleWishlist(userId, listingId, true);
  res.json({ data: profile });
};

const removeWishlist = async (req, res) => {
  const userId = res.locals.session?.user?.id;
  const { listingId } = req.params;
  if (!listingId) {
    sendError(res, 400, "VALIDATION_ERROR", "listingId is required.");
    return;
  }
  const profile = await userService.toggleWishlist(userId, listingId, false);
  res.json({ data: profile });
};

export default {
  getMe,
  updateMe,
  addWishlist,
  removeWishlist,
};
