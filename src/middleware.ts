import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

let _ratelimit: Ratelimit | null | undefined;

function getRatelimit(): Ratelimit | null {
  if (_ratelimit !== undefined) return _ratelimit;
  const url   = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url?.startsWith("https://") && token && token.length > 20) {
    try {
      _ratelimit = new Ratelimit({
        redis:    new Redis({ url, token }),
        limiter:  Ratelimit.slidingWindow(60, "1 m"),
        analytics: true,
        prefix:   "tinted:ratelimit",
      });
    } catch {
      _ratelimit = null;
    }
  } else {
    _ratelimit = null;
  }
  return _ratelimit;
}

function getHostFromUrlString(urlString: string | null): string | null {
  if (!urlString) return null;
  try {
    const parsed = new URL(urlString);
    return parsed.host;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const requestId = crypto.randomUUID();
  const pathname = request.nextUrl.pathname;
  const method = request.method.toUpperCase();

  // ── CSRF Protection for state-changing /api/* requests ──
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/webhooks/") && !pathname.startsWith("/api/cron/")) {
    if (["POST", "PUT", "DELETE", "PATCH"].includes(method)) {
      const originHeader = request.headers.get("origin") || request.headers.get("referer");
      const reqHost = request.headers.get("host") || request.nextUrl.host;
      const originHost = getHostFromUrlString(originHeader);

      const isLocal = reqHost.includes("localhost") || reqHost.includes("127.0.0.1");
      const allowedAppDomain = process.env.NEXT_PUBLIC_APP_URL
        ? getHostFromUrlString(process.env.NEXT_PUBLIC_APP_URL)
        : null;

      let isValid = false;
      if (originHost && reqHost) {
        if (originHost === reqHost) {
          isValid = true;
        } else if (isLocal && (originHost.includes("localhost") || originHost.includes("127.0.0.1"))) {
          isValid = true;
        } else if (allowedAppDomain && originHost === allowedAppDomain) {
          isValid = true;
        }
      }

      if (!isValid) {
        return NextResponse.json(
          {
            error: {
              code: "CSRF_FORBIDDEN",
              message: "Cross-site request forgery protection: Invalid or missing Origin header.",
            },
          },
          { status: 403, headers: { "X-Request-ID": requestId } }
        );
      }
    }
  }

  // ── Global rate limiting ──
  const ratelimit = getRatelimit();
  if (ratelimit) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "127.0.0.1";
    const { success, limit, reset, remaining } = await ratelimit.limit(ip);
    if (!success) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: `Too many requests. Retry in ${Math.ceil((reset - Date.now()) / 1000)}s.`,
          },
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit":     limit.toString(),
            "X-RateLimit-Remaining": remaining.toString(),
            "X-RateLimit-Reset":     reset.toString(),
            "X-Request-ID":          requestId,
          },
        }
      );
    }
  }

  // ── Supabase session refresh ──
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: any[]) {
          cookiesToSet.forEach(({ name, value }: any) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }: any) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Block public admin signup — no authenticated check needed.
  if (pathname === "/signup/admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // ── Onboarding routes: require auth + correct role ──
  if (pathname.startsWith("/onboarding/")) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, onboarding_complete, is_active")
      .eq("id", user.id)
      .single();

    // Suspended during onboarding — shouldn't happen but guard it.
    if (profile && !profile.is_active) {
      return NextResponse.redirect(new URL("/suspended", request.url));
    }

    // Already finished onboarding — don't let them re-run the wizard.
    if (profile?.onboarding_complete) {
      if (profile.role === "seller") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
      if (profile.role === "admin")  return NextResponse.redirect(new URL("/admin", request.url));
      return NextResponse.redirect(new URL("/", request.url));
    }

    // Role mismatch — e.g. a buyer hitting /onboarding/seller.
    if (
      (pathname.startsWith("/onboarding/seller")    && profile?.role !== "seller") ||
      (pathname.startsWith("/onboarding/corporate") && profile?.role !== "corporate") ||
      (pathname.startsWith("/onboarding/buyer")     && profile?.role !== "buyer")
    ) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // ── Auth-required routes ──
  const authRoutes = [
    "/cart", "/checkout", "/orders", "/wishlist",
    "/messages", "/chats", "/quiz", "/account",
  ];
  const isAuthRoute = authRoutes.some((r) => pathname.startsWith(r));
  if (isAuthRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  // ── Seller-only routes ──
  if (pathname.startsWith("/dashboard")) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }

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

  // ── Admin-only routes ──
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  supabaseResponse.headers.set("X-Request-ID", requestId);
  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
