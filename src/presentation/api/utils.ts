import { NextResponse } from "next/server";
import { DomainError } from "@/domain/shared/errors";

/**
 * Standard API response shape for all endpoints.
 */
export interface ApiResponse<T> {
  data?: T;
  meta?: {
    next_cursor?: string;
    has_more?: boolean;
    total_count?: number;
    page?: number;
    total_pages?: number;
    limit?: number;
  };
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/**
 * Create a success response.
 */
export function apiSuccess<T>(data: T, meta?: ApiResponse<T>["meta"], status = 200) {
  return NextResponse.json({ data, meta }, { status });
}

/**
 * Create an error response.
 */
export function apiError(
  code: string,
  message: string,
  status: number = 400,
  details?: Record<string, string[]>,
) {
  return NextResponse.json({ error: { code, message, details } }, { status });
}

/**
 * Handle errors from use cases. Maps DomainErrors to proper HTTP responses.
 */
export function handleApiError(error: unknown): NextResponse {
  if (error instanceof DomainError) {
    return apiError(
      error.code,
      error.message,
      error.statusCode,
      "details" in (error as object) ? (error as { details?: Record<string, string[]> }).details : undefined,
    );
  }

  // Unexpected error — log and return generic 500
  console.error("[API] Unhandled error:", error);
  return apiError("INTERNAL_ERROR", "An unexpected error occurred. Please try again.", 500);
}

/**
 * Parse and clamp pagination params from URL search params.
 */
export function parsePagination(
  searchParams: URLSearchParams,
  defaults: { limit: number; maxLimit: number } = { limit: 20, maxLimit: 50 },
) {
  const cursor = searchParams.get("cursor") || undefined;
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limit = Math.min(
    defaults.maxLimit,
    Math.max(1, parseInt(searchParams.get("limit") || String(defaults.limit), 10)),
  );

  return { cursor, page, limit };
}
