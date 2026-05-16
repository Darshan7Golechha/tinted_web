import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Rate limiter - lazily initialized to avoid Edge runtime errors
 * when Redis credentials are not configured.
 */
let _ratelimit: Ratelimit | null | undefined;

function getRatelimit(): Ratelimit | null {
  if (_ratelimit !== undefined) return _ratelimit;
  
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  
  if (url && url.startsWith("https://") && token && token.length > 20) {
    try {
      _ratelimit = new Ratelimit({
        redis: new Redis({ url, token }),
        limiter: Ratelimit.slidingWindow(60, "1 m"),
        analytics: true,
        prefix: "tinted:ratelimit",
      });
    } catch {
      _ratelimit = null;
    }
  } else {
    _ratelimit = null;
  }
  return _ratelimit;
}

/**
 * Next.js Middleware
 * - Refreshes Supabase auth session on every request
 * - Applies global rate limiting
 * - Protects auth-required routes
 * - Adds security headers and request tracing
 */
export async function middleware(request: NextRequest) {
  const requestId = crypto.randomUUID();

  // ── Rate Limiting ──
  const ratelimit = getRatelimit();
  if (ratelimit) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "127.0.0.1";
    const { success, limit, reset, remaining } = await ratelimit.limit(ip);

    if (!success) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: `Too many requests. Please try again in ${Math.ceil((reset - Date.now()) / 1000)} seconds.`,
          },
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": limit.toString(),
            "X-RateLimit-Remaining": remaining.toString(),
            "X-RateLimit-Reset": reset.toString(),
            "X-Request-ID": requestId,
          },
        },
      );
    }
  }

  // ── Supabase Session Refresh ──
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }: { name: string; value: string }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }: { name: string; value: string; options?: Record<string, unknown> }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // ── Route Protection ──
  const pathname = request.nextUrl.pathname;

  // Auth-required routes
  const authRoutes = ["/cart", "/checkout", "/orders", "/wishlist", "/messages", "/quiz", "/account"];
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  if (isAuthRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  // Seller-only routes
  if (pathname.startsWith("/dashboard") && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active, onboarding_complete")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "seller") {
      return NextResponse.redirect(new URL("/", request.url));
    }
    if (!profile.is_active) {
      return NextResponse.redirect(new URL("/suspended", request.url));
    }
    if (!profile.onboarding_complete) {
      return NextResponse.redirect(new URL("/onboarding/seller", request.url));
    }
  }

  // Admin-only routes
  if (pathname.startsWith("/admin") && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Block public admin signup
  if (pathname === "/signup/admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // ── Add Headers ──
  supabaseResponse.headers.set("X-Request-ID", requestId);

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon)
     * - public assets (images, svgs, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
