import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseReviewRepository } from "@/infrastructure/reviews/supabase-review-repository";
import { ReplyToReview } from "@/application/reviews/use-cases/ReplyToReview";
import { DomainError } from "@/domain/shared/errors/domain-error";

/**
 * POST /api/reviews/[id]/reply — Submit or edit a seller reply to a review
 * Body: { reply: string }
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: reviewId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to reply." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    // 1. Verify seller role
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "seller") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only sellers can reply to reviews." } },
        { status: 403, headers: { "X-Request-ID": requestId } }
      );
    }

    // 2. Enforce rate limit: 20 replies/day per seller
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Count product review replies by this seller today
    const { count: prodRepliesCount, error: prodCountError } = await supabase
      .from("product_reviews")
      .select("id, products!inner(seller_id)", { count: "exact", head: true })
      .eq("products.seller_id", user.id)
      .gte("seller_replied_at", startOfToday.toISOString());

    if (prodCountError) {
      console.error("[API ReviewReply] Product count error:", prodCountError);
      return NextResponse.json(
        { error: { code: "INTERNAL_ERROR", message: "Failed to verify reply limits." } },
        { status: 500, headers: { "X-Request-ID": requestId } }
      );
    }

    // Count vendor review replies by this seller today
    const { count: vendRepliesCount, error: vendCountError } = await supabase
      .from("vendor_reviews")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", user.id)
      .gte("seller_replied_at", startOfToday.toISOString());

    if (vendCountError) {
      console.error("[API ReviewReply] Vendor count error:", vendCountError);
      return NextResponse.json(
        { error: { code: "INTERNAL_ERROR", message: "Failed to verify reply limits." } },
        { status: 500, headers: { "X-Request-ID": requestId } }
      );
    }

    const totalRepliesToday = (prodRepliesCount || 0) + (vendRepliesCount || 0);
    if (totalRepliesToday >= 20) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Rate limit exceeded: Sellers can reply to at most 20 reviews per day.",
          },
        },
        { status: 429, headers: { "X-Request-ID": requestId } }
      );
    }

    // 3. Run ReplyToReview use case
    const body = await request.json();
    const repository = new SupabaseReviewRepository(supabase);
    const useCase = new ReplyToReview(repository);

    await useCase.execute({
      reviewId,
      sellerId: user.id,
      reply: body.reply,
    });

    // Fetch the updated reply state to return it
    const details = await repository.getReviewReplyDetails(reviewId);

    return NextResponse.json(
      {
        data: {
          seller_reply: details?.sellerReply,
          seller_replied_at: details?.sellerRepliedAt,
        },
      },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: unknown) {
    if (error instanceof DomainError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, details: "details" in (error as object) ? (error as { details?: Record<string, string[]> }).details : undefined } },
        { status: error.statusCode, headers: { "X-Request-ID": requestId } }
      );
    }
    console.error("[API ReviewReply POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to submit reply." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
