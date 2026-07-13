import { z } from "zod";

// ─── Entity Interfaces ──────────────────────────────────────

export type ModerationStatus = "approved" | "flagged" | "held_for_review";
export type ReviewSentiment = "positive" | "neutral" | "negative";

export interface ProductReview {
  id: string;
  productId: string;
  buyerId: string;
  orderId: string;
  rating: number;
  comment: string;
  images: string[];
  moderationStatus: ModerationStatus;
  sentiment: ReviewSentiment | null;
  isRemoved: boolean;
  createdAt: Date;
  updatedAt: Date;
  sellerReply: string | null;
  sellerRepliedAt: Date | null;
  sellerReplyUpdatedAt: Date | null;
  /** Joined from profiles — available on read queries */
  buyerName?: string;
  buyerAvatarUrl?: string | null;
}

export interface VendorReview {
  id: string;
  sellerId: string;
  buyerId: string;
  orderId: string;
  rating: number;
  comment: string;
  images: string[];
  moderationStatus: ModerationStatus;
  sentiment: ReviewSentiment | null;
  isRemoved: boolean;
  createdAt: Date;
  updatedAt: Date;
  sellerReply: string | null;
  sellerRepliedAt: Date | null;
  sellerReplyUpdatedAt: Date | null;
  buyerName?: string;
  buyerAvatarUrl?: string | null;
}

export interface ReviewStats {
  avgRating: number;
  reviewCount: number;
  ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

// ─── Zod Validation Schemas ─────────────────────────────────

export const SubmitReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(1000),
  images: z.array(z.string().url()).max(5).default([]),
});

export const SellerReplyInputSchema = z.object({
  reply: z.string().trim().min(1, "Reply must be at least 1 character").max(1000, "Reply must be at most 1000 characters"),
});

export type SubmitReviewInput = z.infer<typeof SubmitReviewSchema>;
