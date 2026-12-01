import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseReviewRepository } from "@/infrastructure/reviews/supabase-review-repository";
import { SubmitProductReview } from "@/application/reviews/use-cases/SubmitProductReview";
import { GetProductReviews } from "@/application/reviews/use-cases/GetProductReviews";
import { DomainError } from "@/domain/shared/errors/domain-error";

/**
 * GET /api/products/[id]/reviews — Fetch product reviews (public)
 * Query params: ?cursor=&limit=&rating=
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: productId } = await params;
  const { searchParams } = new URL(request.url);

  try {
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseReviewRepository(supabase);
    const useCase = new GetProductReviews(repository);

    const result = await useCase.execute({
      productId,
      rating: searchParams.get("rating") ? parseInt(searchParams.get("rating")!) : undefined,
      limit: searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : undefined,
      cursor: searchParams.get("cursor") || undefined,
    });

    return NextResponse.json(
      {
        data: result.reviews,
        stats: result.stats,
        meta: {
          next_cursor: result.nextCursor,
          has_more: result.hasMore,
        },
      },
      { status: 200, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: unknown) {
    console.error("[API ProductReviews GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to retrieve reviews." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

/**
 * POST /api/products/[id]/reviews — Submit product review (authenticated buyers)
 * Body: { rating: number, comment: string, images?: string[] }
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: productId } = await params;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to submit a review." } },
        { status: 401, headers: { "X-Request-ID": requestId } }
      );
    }

    const body = await request.json();
    const repository = new SupabaseReviewRepository(supabase);
    const useCase = new SubmitProductReview(repository);

    const review = await useCase.execute({
      productId,
      buyerId: user.id,
      rating: body.rating,
      comment: body.comment,
      images: body.images,
    });

    return NextResponse.json(
      { data: review },
      { status: 201, headers: { "X-Request-ID": requestId } }
    );
  } catch (error: unknown) {
    if (error instanceof DomainError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, details: "details" in (error as object) ? (error as { details?: Record<string, string[]> }).details : undefined } },
        { status: error.statusCode, headers: { "X-Request-ID": requestId } }
      );
    }
    console.error("[API ProductReviews POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to submit review." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
