export type NotificationType =
  | "order_placed"
  | "order_paid"
  | "order_accepted"
  | "order_declined"
  | "order_shipped"
  | "order_delivered"
  | "review_received"
  | "review_reply_received"
  | "message_received"
  | "custom_request_responded"
  | "payout_processed"
  | "payout_failed"
  | "kyc_approved"
  | "kyc_rejected"
  | "badge_expiring"
  | "badge_expired"
  | "return_request_received"
  | "dispute_raised"
  | "dispute_resolved"
  | "order_auto_cancelled";

export const ALL_NOTIFICATION_TYPES: NotificationType[] = [
  "order_placed",
  "order_paid",
  "order_accepted",
  "order_declined",
  "order_shipped",
  "order_delivered",
  "review_received",
  "review_reply_received",
  "message_received",
  "custom_request_responded",
  "payout_processed",
  "payout_failed",
  "kyc_approved",
  "kyc_rejected",
  "badge_expiring",
  "badge_expired",
  "return_request_received",
  "dispute_raised",
  "dispute_resolved",
  "order_auto_cancelled",
];
