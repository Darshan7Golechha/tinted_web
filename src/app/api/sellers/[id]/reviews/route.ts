import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseReviewRepository } from "@/infrastructure/reviews/supabase-review-repository";
import { SubmitVendorReview } from "@/application/reviews/use-cases/SubmitVendorReview";
import { GetVendorReviews } from "@/application/reviews/use-cases/GetVendorReviews";
import { DomainError } from "@/domain/shared/errors/domain-error";

/**
 * GET /api/sellers/[id]/reviews — Fetch vendor reviews (public)
 * Query params: ?cursor=&limit=&rating=
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: sellerId } = await params;
  const { searchParams } = new URL(request.url);

  try {
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseReviewRepository(supabase);
    const useCase = new GetVendorReviews(repository);

    const result = await useCase.execute({
      sellerId,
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
    console.error("[API VendorReviews GET] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to retrieve vendor reviews." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}

/**
 * POST /api/sellers/[id]/reviews — Submit vendor review (authenticated buyers)
 * Body: { rating: number, comment: string, images?: string[] }
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = request.headers.get("X-Request-ID") || crypto.randomUUID();
  const { id: sellerId } = await params;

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
    const useCase = new SubmitVendorReview(repository);

    const review = await useCase.execute({
      sellerId,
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
    console.error("[API VendorReviews POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to submit vendor review." } },
      { status: 500, headers: { "X-Request-ID": requestId } }
    );
  }
}
