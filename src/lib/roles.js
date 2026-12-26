export const ROLES = ["user", "seller", "admin"];
export const SELLER_STATUSES = ["pending", "approved", "rejected"];

export function isRole(value) {
  return typeof value === "string" && ROLES.includes(value);
}

export function isSellerStatus(value) {
  return typeof value === "string" && SELLER_STATUSES.includes(value);
}
