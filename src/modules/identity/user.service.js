import userRepository from "./user.repository.js";

function toPublicProfile(user) {
  if (!user) return null;
  return {
    id: user._id.toHexString(),
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    phone: user.phone ?? "",
    address: user.address ?? "",
    role: user.role ?? "user",
    sellerStatus: user.sellerStatus ?? null,
    businessName: user.businessName ?? "",
    businessDescription: user.businessDescription ?? "",
    isBanned: Boolean(user.isBanned),
    wishlist: Array.isArray(user.wishlist) ? user.wishlist : [],
    createdAt: user.createdAt ?? null,
  };
}

async function getProfile(userId) {
  const user = await userRepository.findById(userId);
  return toPublicProfile(user);
}

async function updateProfile(userId, body, role) {
  const updates = {};
  if (typeof body.name === "string" && body.name.trim()) {
    updates.name = body.name.trim();
  }
  if (typeof body.image === "string") {
    updates.image = body.image.trim();
  }
  if (typeof body.phone === "string") {
    updates.phone = body.phone.trim();
  }
  if (typeof body.address === "string") {
    updates.address = body.address.trim();
  }
  if (role === "seller") {
    if (typeof body.businessName === "string") {
      updates.businessName = body.businessName.trim();
    }
    if (typeof body.businessDescription === "string") {
      updates.businessDescription = body.businessDescription.trim();
    }
  }
  const updated = await userRepository.updateProfile(userId, updates);
  return toPublicProfile(updated);
}

async function toggleWishlist(userId, listingId, add) {
  const updated = add
    ? await userRepository.addToWishlist(userId, listingId)
    : await userRepository.removeFromWishlist(userId, listingId);
  return toPublicProfile(updated);
}

export default {
  toPublicProfile,
  getProfile,
  updateProfile,
  toggleWishlist,
};
