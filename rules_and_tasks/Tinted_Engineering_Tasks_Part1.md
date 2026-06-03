# TINTED — Engineering Task Breakdown (Part 1 of 3)
## Domains 1–8: Auth, Onboarding, Profiles, Products, Discovery, Gift Quiz

> Every task includes rate limiting, pagination, validation, security, error handling, and edge cases.

---

## DOMAIN 1: Users & Authentication

### 1.1 — Email + Password Signup (Buyer / Seller / Corporate)

**API**: `POST /api/auth/signup`

| Aspect | Specification |
|---|---|
| Rate Limit | 5 requests/IP/minute. 20 requests/IP/hour. |
| Validation | Email: RFC 5322 format, max 254 chars. Password: min 8 chars, 1 number, 1 special char. Full name: 2–100 chars, no script tags. |
| Sanitisation | Strip HTML/JS from all text inputs before DB insert. |
| Duplicate Check | Check `profiles.email` uniqueness before Supabase `signUp`. Return `409 Conflict` if exists. |
| Error Messages | Already registered → "An account with this email already exists. Try logging in instead." |
| OTP Expiry | Supabase default 60 min. Show "This link has expired. Click below to get a new one." with resend button. |
| Resend Limit | Max 3 resend attempts per email per hour. |
| DB Trigger | Supabase trigger creates `profiles` row from `auth.users` metadata on signup. |
| Role Validation | Role must be one of: `buyer`, `seller`, `corporate`. Reject anything else server-side. |
| Tests | Unit: validation rules. Integration: full signup → verify → profile created. Edge: duplicate email, expired OTP, SQL injection in name field. |

### 1.2 — Google OAuth Signup/Login

**API**: `POST /api/auth/google`

| Aspect | Specification |
|---|---|
| Rate Limit | 10 requests/IP/minute. |
| Flow | Supabase OAuth → Google popup → callback at `/auth/callback`. |
| Account Linking | If email exists in `profiles`, Supabase auto-links. No duplicate account. |
| Callback Page | Exchange code for session. Read `user_metadata.role`. Redirect by role. |
| Missing Role | If Google user has no role in metadata, redirect to `/signup/select-role`. |
| Error Handling | Google popup blocked → show "Please allow popups". OAuth denied → show "Google sign-in was cancelled." |
| Tests | Unit: callback handler. Integration: full OAuth flow. Edge: popup blocked, existing email linking. |

### 1.3 — Login (Email + Password)

**API**: `POST /api/auth/login`

| Aspect | Specification |
|---|---|
| Rate Limit | 5 requests/IP/minute. 10 failed attempts → 15 min lockout per email. |
| Brute Force | After 10 consecutive failed attempts for same email, lock account for 15 min. Log as security event. |
| Validation | Email format check. Password non-empty. |
| Session | Supabase JWT. Store in httpOnly cookie. Access token + refresh token. |
| Suspended Account | Check `profiles.is_active`. If false → "Your account has been suspended. Contact support@tinted.in" |
| Unverified Email | Block login → "Please verify your email first. Check your inbox for a verification link." |
| Role Redirect | buyer → `/home`, seller → `/dashboard`, corporate → `/home`, admin → `/admin`. |
| Onboarding Check | If `onboarding_complete = false`, redirect to role-specific onboarding instead. |
| Tests | Unit: role redirect logic. Integration: login → session → redirect. Edge: suspended, unverified, wrong password, lockout. |

### 1.4 — Admin Account Creation (Invite-Only)

**API**: `POST /api/admin/invite`

| Aspect | Specification |
|---|---|
| Auth | Requires superadmin JWT. Check `admin_profiles.is_superadmin = true`. |
| Rate Limit | 3 invites/hour per superadmin. |
| Invite Link | UUID token, valid 48 hours. Stored in `admin_invites` table. |
| 2FA Enforcement | Admin must set up TOTP before accessing any admin page. |
| Audit Log | Log invite action to `admin_audit_log`. |
| Public Access Block | `GET /signup/admin` → 302 redirect to `/`. |
| Tests | Unit: permission check. Integration: invite → accept → 2FA setup → dashboard access. Edge: expired invite, non-superadmin attempt. |

### 1.5 — Session Management & JWT Refresh

| Aspect | Specification |
|---|---|
| Access Token TTL | 1 hour (Supabase default). |
| Refresh Token TTL | 7 days. |
| Refresh Flow | Auto-refresh via Supabase client middleware. If refresh fails → redirect to `/login`. |
| Concurrent Sessions | Allow up to 5 active sessions per user. Oldest session invalidated on 6th login. |
| Logout | `POST /api/auth/logout` — invalidate current session server-side. Clear cookies. |
| Tests | Token expiry, refresh cycle, concurrent session limit. |

### 1.6 — Row-Level Security (RLS) Policies

| Table | Policy | Rule |
|---|---|---|
| `profiles` | Read own | `auth.uid() = id` |
| `profiles` | Update own | `auth.uid() = id` |
| `profiles` | Admin read all | `role = 'admin'` in requesting user's profile |
| `seller_profiles` | Public read | SELECT always allowed (public fields only) |
| `seller_profiles` | Seller write own | `auth.uid() = id` |
| `corporate_profiles` | Read own | `auth.uid() = id` |
| `admin_profiles` | Superadmin read all | `is_superadmin = true` |

**Tests**: Verify each RLS policy with correct and incorrect user contexts.

---

## DOMAIN 2: Buyer Onboarding

### 2.1 — Complete Buyer Onboarding

**API**: `PUT /api/buyers/onboarding`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT required. |
| Rate Limit | 5 requests/min per user. |
| Fields | Display Name (required, 2–60 chars). Profile Photo (optional, max 5MB, JPEG/PNG). |
| Photo Upload | Upload to Supabase Storage `avatars/buyers/{user_id}`. Generate signed URL. |
| Image Validation | Check MIME type server-side (not just extension). Reject non-image files. |
| Image Processing | Resize to max 400×400px server-side. Convert to WebP for storage efficiency. |
| Completion | Set `profiles.onboarding_complete = true`. Set `profiles.full_name` and `profiles.avatar_url`. |
| Idempotency | If already complete, allow re-submission (acts as profile update). |
| Tests | Unit: validation. Integration: upload + DB update. Edge: oversized file, wrong MIME type, re-submission. |

### 2.2 — Update Buyer Profile (Post-Onboarding)

**API**: `PUT /api/buyers/profile`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. `auth.uid() = profiles.id`. |
| Rate Limit | 10 requests/min per user. |
| Fields | Same as onboarding. Changes take effect immediately. |
| Old Photo Cleanup | Delete previous avatar from Storage when new one uploaded. |
| Tests | Update name only, update photo only, update both. |

---

## DOMAIN 3: Seller Onboarding & KYC

### 3.1 — Seller Onboarding Wizard (3 Steps)

**API**: `PUT /api/sellers/onboarding/step/{1|2|3}`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT required. |
| Rate Limit | 10 requests/min per user. |
| Step 1 — Store Identity | Store Name (required, 3–60 chars, unique check). City & State (required). Bio (max 500 chars). Cover Photo (max 10MB, JPEG/PNG). Profile Photo (max 5MB). |
| Step 2 — Specializations | Min 1 tag, max 10 tags. Validate each tag against fixed allowed list (27 tags). Reject unknown tags. |
| Step 3 — KYC (Optional) | PAN: validate format `AAAAA9999A`. IFSC: validate format (11 chars, starts with alpha). Bank account: 9–18 digits. Account holder name: 2–100 chars. |
| Auto-Save | Save progress on each step. Seller can exit and resume. Track `current_step` in `seller_profiles`. |
| Store Slug | Auto-generate URL-safe slug from store name. Check uniqueness. Allow one manual change. |
| KYC Encryption | PAN, bank account number encrypted at rest using Supabase column-level encryption. |
| Completion | Set `profiles.onboarding_complete = true` after Step 2 (KYC is optional). |
| Tests | Each step independently. Full wizard. Resume from step 2. Duplicate store name. Invalid PAN format. |

### 3.2 — Submit KYC (Post-Onboarding)

**API**: `POST /api/sellers/kyc`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. |
| Rate Limit | 3 submissions/day per seller. |
| Status Flow | `pending → submitted → approved / rejected` |
| Validation | PAN format, IFSC format, bank account digits, holder name length. |
| Encryption | Encrypt PAN and bank account before DB insert. |
| Notification | On submit → admin gets in-app + email notification for KYC queue. |
| Resubmission | If rejected, seller can resubmit with corrected details. Previous submission archived. |
| Tests | Submit, approve, reject, resubmit. Invalid PAN. |

### 3.3 — Verification Badge (Recurring Payment)

**API**: `POST /api/sellers/verification/subscribe`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. KYC must be `approved`. |
| Rate Limit | 3 requests/min. |
| Payment | Razorpay Subscriptions. Monthly or annual plan. |
| Activation | On payment success → set `is_verified = true`, set `verification_expires_at`. |
| Renewal | Auto-renew via Razorpay. If payment fails → 3-day grace period → badge deactivated. |
| Expiry Check | Daily Edge Function cron: check all `verification_expires_at < NOW()`. Deactivate expired badges. |
| Notifications | 7 days before expiry → warning. On expiry → deactivation notice. Payment failure → daily reminders for 3 days. |
| Tests | Subscribe, renew, fail, grace period, expiry. Non-KYC seller attempt. |

---

## DOMAIN 4: Corporate Buyer Onboarding

### 4.1 — Complete Corporate Onboarding

**API**: `PUT /api/corporate/onboarding`

| Aspect | Specification |
|---|---|
| Auth | Corporate JWT required. |
| Rate Limit | 5 requests/min. |
| Fields | Company Name (required, pre-filled, 2–200 chars). GST Number (optional, validate 15-char GSTIN format if provided). Billing Address (optional at onboarding, JSONB). |
| GST Validation | If provided: format `[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{1}Z[A-Z0-9]{1}`. |
| Completion | Set `corporate_profiles.onboarding_complete = true`. |
| Tests | With GST, without GST, invalid GST format, billing address JSONB validation. |

---

## DOMAIN 5: Seller Profile & Storefront

### 5.1 — Get Public Storefront

**API**: `GET /api/shop/{store_slug}`

| Aspect | Specification |
|---|---|
| Auth | Public — no auth required. |
| Rate Limit | 60 requests/IP/min (public endpoint). |
| SSR | Server-side rendered for SEO. `Cache-Control: s-maxage=300, stale-while-revalidate=600`. |
| Response | Header: store name, avatar, cover photo, bio (truncated 120 chars), location, stats, verified badge, bulk-ready badge. |
| Stats Computation | Total products, avg rating, total reviews, member since year. Cached, recomputed hourly. |
| Credibility Signals | Response rate, avg response time, fulfilment rate — all computed metrics. |
| 404 Handling | Invalid slug → 404 page with "This store doesn't exist" and search suggestions. |
| Tests | Valid slug, invalid slug, verified vs non-verified seller, empty store. |

### 5.2 — Storefront Products Tab

**API**: `GET /api/shop/{store_slug}/products`

| Aspect | Specification |
|---|---|
| Pagination | Cursor-based. `?cursor={last_product_id}&limit=20`. Max limit: 50. Default: 20. |
| Filtering | `?category={category}` — validate against fixed list. |
| Sorting | `?sort=newest|price_asc|price_desc|popular`. Default: newest. |
| Response | `{ data: Product[], meta: { next_cursor, has_more, total_count } }` |
| Cache | `s-maxage=60`. |
| Tests | Pagination (first page, next page, last page). Filters. Empty results. |

### 5.3 — Storefront Reviews Tab

**API**: `GET /api/shop/{store_slug}/reviews`

| Aspect | Specification |
|---|---|
| Pagination | Cursor-based. `?cursor={last_review_id}&limit=10`. Max limit: 30. Default: 10. |
| Response | Reviews with star breakdown aggregate. Seller replies inline. |
| Filtering | `?rating=5|4|3|2|1` — filter by star rating. |
| Sorting | `?sort=newest|oldest|highest|lowest`. Default: newest. |
| Tests | Pagination, star filter, empty reviews, reviews with seller replies. |

### 5.4 — Catalog PDF Upload

**API**: `POST /api/sellers/catalog`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. |
| Rate Limit | 3 uploads/day. |
| File Validation | PDF only (MIME check). Max 20MB. |
| Watermarking | Edge Function adds watermark: "Downloaded from Tinted.in — {StoreName}". |
| Storage | `catalogs/{seller_id}/catalog.pdf` in Supabase Storage. |
| Old File | Delete previous catalog on new upload. |
| Tests | Upload, replace, oversized file, non-PDF file. |

### 5.5 — Download Catalog

**API**: `GET /api/shop/{store_slug}/catalog/download`

| Aspect | Specification |
|---|---|
| Auth | Any authenticated user. Guests → "Sign in to download this catalog." |
| Rate Limit | 10 downloads/user/hour per catalog. |
| Signed URL | Generate Supabase signed URL, valid 60 min. |
| No Catalog | If seller hasn't uploaded → 404 with "No catalog available." |
| Tests | Authenticated download, guest blocked, expired URL, missing catalog. |

---

## DOMAIN 6: Products & Listings

### 6.1 — Create Product Listing

**API**: `POST /api/products`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. `kyc_status = 'approved'` required. |
| Rate Limit | 20 products/day per seller. 5 requests/min. |
| Required Fields | Title (1–100 chars). Description (max 2000 chars, sanitize HTML). Price (> 0, max 2 decimal places, max ₹9,99,999). Product type (`direct|custom|made_to_order`). Category (from fixed 18-item list). Occasion tags (from fixed 15-item list, array). At least 1 image (max 8). |
| Optional Fields | Discounted price (must be < price if set). Video (max 100MB, MP4/MOV). Delivery estimate (max 200 chars). Shipping cost (≥ 0). MOQ (≥ 1, ≤ 10000). Gift wrap toggle + price. Personalisation instructions (max 500 chars). `accepts_branding` boolean. |
| Image Upload | Upload to `products/{seller_id}/{product_id}/`. Validate MIME. Resize thumbnails. Max 10MB each. |
| Video Upload | Upload to `products/{seller_id}/{product_id}/video`. Validate MIME. |
| Thumbnail | Auto-set `thumbnail_url` to first image. |
| Default State | `is_published = false` (draft). Seller must explicitly publish. |
| Category Validation | Server-side validate against hardcoded enum. Reject unknown categories. |
| Tag Validation | Each occasion tag validated against allowed list. Max 15 tags. |
| KYC Gate | If `kyc_status != 'approved'` → 403 with "Complete KYC to start selling." |
| Tests | Valid creation, missing required field, invalid category, too many images, KYC not approved, price validation. |

### 6.2 — Update Product

**API**: `PUT /api/products/{id}`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. Must own the product (`products.seller_id = auth.uid()`). |
| Rate Limit | 30 requests/min per seller. |
| Ownership Check | 403 if `seller_id != auth.uid()`. |
| Partial Update | Accept partial fields. Only update provided fields. |
| Image Management | Support add/remove/reorder images. Maintain min 1 constraint. |
| Price Change | If product has active orders in `pending` or `processing`, block price change. Return 409. |
| Tests | Update title, update price, add/remove images, non-owner attempt, price change with active orders. |

### 6.3 — Publish / Unpublish Product

**API**: `PATCH /api/products/{id}/publish`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT + ownership. |
| Publish Checks | All required fields must be filled. KYC must be approved. At least 1 image. |
| Unpublish | Always allowed. Active cart items referencing this product show "This item is no longer available." |
| Tests | Publish with valid data, publish with missing fields, unpublish with items in carts. |

### 6.4 — Archive Product

**API**: `PATCH /api/products/{id}/archive`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT + ownership. |
| Behaviour | Set `is_archived = true`. Remove from search index. Not shown publicly. |
| Active Orders | Block archive if product has orders in `pending`, `paid`, or `processing`. |
| Tests | Archive with no orders, archive with active orders, unarchive. |

### 6.5 — Product Variants CRUD

**API**: `POST/PUT/DELETE /api/products/{id}/variants`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT + ownership. |
| Create | Variant type (max 50 chars). Variant name (max 50 chars). Price modifier (can be negative). Stock status. Sort order. |
| Limits | Max 20 variants per product. |
| Delete | Soft-delete. Don't remove if referenced in active orders. |
| Tests | Create, update modifier, delete, max variant limit, referenced in order. |

### 6.6 — Notify Me (Out of Stock)

**API**: `POST /api/products/{id}/notify-me`

| Aspect | Specification |
|---|---|
| Auth | Optional. Guest can provide email. Authenticated user auto-uses their email. |
| Rate Limit | 3 requests/product/user/day. 10 requests/IP/hour for guests. |
| Duplicate Check | One notification per email per product. Upsert behaviour. |
| Notification Trigger | When seller changes `stock_status` back to `in_stock`, Edge Function sends email to all subscribers. Set `notified_at`. |
| Cleanup | Delete entries older than 90 days. |
| Tests | Subscribe, duplicate, notification on restock, guest vs authenticated. |

### 6.7 — Increment View Count

**API**: `POST /api/products/{id}/view`

| Aspect | Specification |
|---|---|
| Rate Limit | 1 view/product/user/5min (debounce). 1 view/product/IP/5min for guests. |
| Implementation | Use Redis or in-memory cache for debounce. Batch update DB every 5 min. |
| Bot Filtering | Check User-Agent. Ignore known bot signatures. |
| Tests | Single view, debounce within 5 min, batch update. |

---

## DOMAIN 7: Discovery, Feed & Search

### 7.1 — Home Feed

**API**: `GET /api/feed`

| Aspect | Specification |
|---|---|
| Auth | Optional. Authenticated users get personalised feed. Guests get default. |
| Rate Limit | 30 requests/min per user/IP. |
| Pagination | Cursor-based. `?cursor={cursor}&limit=20`. Max limit: 50. Default: 20. |
| Algorithm (Authenticated) | 40% personalised (past orders/wishlist/search categories). 30% trending (most orders last 7 days). 20% new arrivals (last 14 days). 10% verified sellers (unseen products). |
| Algorithm (Guest) | 50% trending. 30% new arrivals. 20% verified sellers. |
| Response | `{ data: ProductCard[], meta: { next_cursor, has_more }, sections: { trending: ProductCard[], new_arrivals: ProductCard[] } }` |
| Cache | Per-user feed: cache 5 min. Guest feed: cache 2 min. |
| Performance | Pre-compute trending/new arrivals hourly via Edge Function. Store in materialized view or cache. |
| Tests | Authenticated with history, authenticated without history, guest, pagination, empty feed. |

### 7.2 — Search Products

**API**: `GET /api/search`

| Aspect | Specification |
|---|---|
| Auth | Public — no auth required. |
| Rate Limit | 30 requests/min per user/IP. |
| Pagination | Offset-based. `?page=1&limit=20`. Max limit: 50. Default: 20. |
| Query | `?q={search_term}` — min 1 char, max 200 chars. Sanitize for SQL injection. |
| Debounce | Frontend: 400ms after user stops typing. |
| Full-text Search | PostgreSQL `ts_vector` on `products.title` and `products.description`. Weighted: title (A), description (B). |
| Filters | `category`, `occasion`, `min_price`, `max_price`, `product_type`, `seller_type` (any/verified/bulk_ready), `rating` (any/4+/3+), `city`. All validated server-side. |
| Sorting | `sort=relevance|price_asc|price_desc|newest|popular`. Default: relevance. |
| Response | `{ data: ProductCard[], meta: { page, limit, total_count, total_pages }, filters_applied: {...}, seller_ribbon: SellerCard[] }` |
| Seller Ribbon | Page 1 only: up to 5 matching sellers (avatar, name, rating). |
| Empty State | 0 results → return `suggestions: string[]` with 6 popular categories. |
| Search Logging | Log every search to `search_logs`. Fire-and-forget (don't block response). |
| Performance | Index: `GIN` index on `ts_vector`. Index on `category`, `occasion_tags`, `price`. |
| Tests | Keyword search, filtered search, empty results, pagination, sort orders, SQL injection attempt. |

### 7.3 — Search Suggestions (Autocomplete)

**API**: `GET /api/search/suggestions`

| Aspect | Specification |
|---|---|
| Rate Limit | 60 requests/min per user/IP (higher for autocomplete). |
| Query | `?q={partial}` — fires after 2+ chars. |
| Response | `{ products: string[4], stores: string[4] }` — up to 4 product titles + 4 store names. |
| Performance | Use `LIKE '{query}%'` on indexed columns. Max 50ms response target. |
| Cache | Cache popular queries for 5 min. |
| Tests | 2-char query, partial match, no matches, special characters. |

### 7.4 — Browse Pages (Pre-set Filters)

**API**: `GET /api/browse/{type}/{value}`

| Aspect | Specification |
|---|---|
| Rate Limit | 30 requests/min per IP. |
| Routes | `/browse/occasion/{tag}`, `/browse/category/{cat}`, `/browse/under-500`, `/browse/new-arrivals`, `/browse/trending`, `/browse/verified-sellers`, `/browse/recipient/{type}`. |
| Validation | Validate `type` and `value` against allowed lists. 404 for invalid combos. |
| Pagination | Same as search: offset-based, limit 20, max 50. |
| SSG | Pre-generate common browse pages at build time (SSG). Revalidate every 10 min. |
| Tests | Each browse route, invalid route, pagination. |

### 7.5 — Trending & New Arrivals Computation

| Aspect | Specification |
|---|---|
| Trending | Edge Function cron (hourly). Count orders per product in last 7 days. Store top 100 in `trending_products` materialized view. |
| New Arrivals | Query: `WHERE is_published = true AND created_at > NOW() - INTERVAL '14 days' ORDER BY created_at DESC`. |
| Cache | Trending results cached for 1 hour. New arrivals cached for 15 min. |
| Tests | Hourly recomputation, empty trending, new product appears in arrivals. |

---

## DOMAIN 8: Gift Quiz & Recommendation

### 8.1 — Run Gift Quiz

**API**: `POST /api/quiz/run`

| Aspect | Specification |
|---|---|
| Auth | Optional. Works for guests too. |
| Rate Limit | 10 requests/min per user/IP. 50 requests/hour per IP. |
| Input Validation | 4 required answers. Each answer validated against allowed options. |
| AI Call | Claude `claude-sonnet-4-20250514`. Temperature: 0. Max tokens: 1024. |
| AI Input Sanitization | Strip HTML/scripts from all answers before sending to Claude. |
| AI Output Validation | Parse JSON response. Validate against expected schema. If malformed → fallback to direct filter mapping (no AI). |
| Fallback | If Claude API is down or returns invalid JSON → map answers directly to search filters without AI interpretation. |
| Timeout | Claude API timeout: 10 seconds. If exceeded → use fallback. |
| Response | `{ search_query: SearchQuery, explanation: string, results: ProductCard[] }` |
| Result Pagination | Same as search: offset-based, limit 20. |
| Cost Control | Log all AI calls with token count. Alert if daily cost exceeds threshold. |
| Tests | All answer combinations, malformed AI response, Claude timeout, fallback path, rate limit. |

---

*Continued in Part 2 →*
