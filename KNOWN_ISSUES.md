# Known Deferred Issues & Vulnerabilities

This document tracks known security advisories and technical debt items that are deliberately deferred due to breaking changes or external dependencies, ensuring they are not forgotten.

---

## 1. PostCSS Advisory (GHSA-qx2v-qp2m-jg93 / GHSA-6g55-p6wh-862q)

- **Package Affected**: `postcss` (nested dependency of `next`)
- **Severity**: High
- **Advisories**:
  - `GHSA-qx2v-qp2m-jg93` (PostCSS XSS via unescaped `</style>` in CSS stringify output)
  - `GHSA-6g55-p6wh-862q` (Arbitrary file read via `sourceMappingURL` in CSS comments)
- **Status**: Deferred
- **Fix Path**: Upgrading to `next@16.x`
- **Rationale**:
  - Next.js `15.5.x` locks its internal `postcss` dependency version.
  - Upgrading to `next@16` is a major breaking upgrade requiring significant API migration work across the App Router codebase.
  - Dependency overrides for `sharp` (0.35+) were successfully applied, but `next@15` does not allow overriding its internal `postcss` bundle.
- **CI Allowlist**: Explicitly allowed in `.github/workflows/ci.yml` under the security audit step. Any *other* high or critical vulnerability will fail the build.

---

## 2. Production Pre-Deploy Configuration Requirements

Before deploying to production environments (Vercel, AWS, Cloudflare, etc.), verify the following environment variables:

1. **`NEXT_PUBLIC_APP_URL`**:
   - Must be set to the exact production domain (e.g. `https://tinted.in` or `https://www.tinted.in`).
   - Rationale: Controls OAuth redirect URLs, magic link origins, and CSRF origin validation matching.

2. **`CRON_SECRET`**:
   - Must be configured with a strong random secret token.
   - Rationale: Enforces fail-closed Bearer authentication for all scheduled endpoints under `/api/cron/*`.

---

## 3. Placeholder Infrastructure Credentials (Resend Email & Upstash Redis)

- **Affected Variables**:
  - `RESEND_API_KEY`: Currently set to placeholder `your-resend-api-key`.
  - `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`: Currently set to placeholder `your-upstash-redis-url`.
- **Impact**:
  - Real email delivery (order confirmation emails, buyer notification emails, KYC status emails, dispute escalations) fails open or is skipped in runtime environments.
  - Sliding-window chat rate limiting (`checkRateLimit()`) fails open when Redis connection credentials are missing.
- **Launch Checklist Blocker**:
  - Full end-to-end verification of order confirmation email delivery, seller KYC rejection notifications, and chat rate-limit enforcement cannot be trusted until valid credentials (even test-tier) are provisioned.


