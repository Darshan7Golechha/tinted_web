export type BulkRequestStatus =
  | "REQUESTED"
  | "UNDER_REVIEW"
  | "NEGOTIATING"
  | "QUOTED"
  | "QUOTE_ACCEPTED"
  | "PAYMENT_PENDING"
  | "PAID"
  | "IN_PRODUCTION"
  | "READY_TO_SHIP"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"
  | "EXPIRED"
  | "DISPUTED";

const ALLOWED_TRANSITIONS: Record<BulkRequestStatus, BulkRequestStatus[]> = {
  REQUESTED: ["UNDER_REVIEW", "NEGOTIATING", "QUOTED", "REJECTED", "CANCELLED"],
  UNDER_REVIEW: ["NEGOTIATING", "QUOTED", "REJECTED", "CANCELLED"],
  NEGOTIATING: ["QUOTED", "REJECTED", "CANCELLED"],
  QUOTED: ["QUOTE_ACCEPTED", "NEGOTIATING", "REJECTED", "CANCELLED", "EXPIRED"],
  QUOTE_ACCEPTED: ["PAYMENT_PENDING", "CANCELLED"],
  PAYMENT_PENDING: ["PAID", "CANCELLED", "EXPIRED"],
  PAID: ["IN_PRODUCTION", "CANCELLED", "DISPUTED"],
  IN_PRODUCTION: ["READY_TO_SHIP", "CANCELLED", "DISPUTED"],
  READY_TO_SHIP: ["SHIPPED", "CANCELLED", "DISPUTED"],
  SHIPPED: ["DELIVERED", "DISPUTED"],
  DELIVERED: ["COMPLETED", "DISPUTED"],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
  EXPIRED: [],
  DISPUTED: ["COMPLETED", "CANCELLED"],
};

export function isValidBulkStatusTransition(
  current: BulkRequestStatus,
  next: BulkRequestStatus
): boolean {
  if (current === next) return true;
  const allowed = ALLOWED_TRANSITIONS[current] || [];
  return allowed.includes(next);
}
