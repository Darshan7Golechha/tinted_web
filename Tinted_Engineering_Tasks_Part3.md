# TINTED — Engineering Task Breakdown (Part 3 of 3)
## Domains 18–25: Collections, Analytics, Returns, Disputes, Admin, AI, Architecture, Cross-Cutting

---

## DOMAIN 18: Collections & Seasonal

### 18.1 — Create Collection (Admin)

**API**: `POST /api/admin/collections`

| Aspect | Specification |
|---|---|
| Auth | Admin JWT + 2FA verified. |
| Rate Limit | 20 requests/min. |
| Input | `{ name (required, max 100 chars), description (optional, max 500 chars), cover_image_url (optional, max 10MB), collection_type: "platform" }` |
| Tests | Create, missing name, admin auth check. |

### 18.2 — Create Collection (Seller)

**API**: `POST /api/dashboard/collections`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. |
| Rate Limit | 10 collections/day. |
| Limit | Max 20 collections per seller. |
| Products | Can only add own products. Validate `products.seller_id = auth.uid()`. |
| Tests | Create, add own products, attempt to add other seller's product (403), max limit. |

### 18.3 — Add/Remove Products in Collection

**API**: `POST/DELETE /api/collections/{id}/products`

| Aspect | Specification |
|---|---|
| Auth | Owner (admin or seller). |
| Limit | Max 100 products per collection. |
| Sort Order | Drag-and-drop reorder via `sort_order` field. |
| Validation | Product must be published. Duplicate check: `UNIQUE (collection_id, product_id)`. |

### 18.4 — Activate / Feature Collections (Admin)

**API**: `PATCH /api/admin/collections/{id}/activate` and `PATCH /api/admin/collections/{id}/feature`

| Aspect | Specification |
|---|---|
| Homepage Limit | Max 4 active collections on homepage at any time. |
| Featured | Max 1 featured (hero banner) at any time. Setting new featured → unfeatured old. |
| Sort Order | Admin sets `sort_order` (1–4) for homepage position. |
| Tests | Activate, exceed 4 limit, feature swap, deactivate. |

### 18.5 — Browse Collection (Public)

**API**: `GET /api/collections/{id}`

| Aspect | Specification |
|---|---|
| Auth | Public. |
| Pagination | Offset-based. `?page=1&limit=20`. Max 50. |
| Response | Collection details + paginated products sorted by `sort_order`. |
| Cache | `s-maxage=300`. |

---

## DOMAIN 19: Seller Analytics Dashboard

### 19.1 — Get Dashboard Data

**API**: `GET /api/dashboard/analytics`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. |
| Rate Limit | 20 requests/min. |
| Period | `?period=7d|30d|90d|all`. Default: 30d. |
| Sections | `?sections=revenue,orders,products,customers,reviews,pricing,trends,dropoff,response` — comma-separated. Default: all. |
| Response | `{ key_metrics: {...}, sections: { revenue: {...}, orders: {...}, ... } }` |
| Key Metrics | Total revenue, total orders, AOV, conversion rate, repeat customer rate, avg response time. |
| Computation | Heavy queries cached for 15 min per seller per period. |
| Performance | Use pre-aggregated materialized views for common queries. Refresh hourly. |
| Tests | Each period, each section, empty data (new seller), cache invalidation. |

### 19.2 — Revenue Analytics

| Metrics | Total revenue, growth % vs previous period, revenue by product (top 10), revenue by category, revenue by price range. |
| Computation | `SUM(orders.total_price) WHERE seller_id = auth.uid() AND status IN ('delivered', 'completed')`. |

### 19.3 — Order Analytics

| Metrics | Total orders, orders by status (pie chart data), AOV, cancellation rate. |
| Computation | `COUNT(*)`, `AVG(total_price)`, `COUNT(cancelled) / COUNT(*)`. |

### 19.4 — Product Performance

| Metrics | Best-selling by quantity (top 10), top revenue products (top 10), low-conversion products (high views / low sales, top 5), out-of-stock frequency. |

### 19.5 — Customer Analytics

| Metrics | Total unique buyers, new vs returning, repeat purchase rate, customer lifetime value (top 10), top customers by spend (top 10). |

### 19.6 — Review Analytics

| Metrics | Avg rating, star distribution, total reviews, recent sentiment (AI: positive/neutral/negative count for last 30 days). |
| AI Sentiment | Batch process via Claude. Cache results. |

### 19.7 — Export CSV

**API**: `GET /api/dashboard/analytics/export/csv`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. |
| Rate Limit | 5 exports/hour. |
| Input | `?section={section}&period={period}`. |
| Response | CSV file download. `Content-Type: text/csv`. |
| Tests | Export each section, large dataset, empty data. |

### 19.8 — Export PDF

**API**: `GET /api/dashboard/analytics/export/pdf`

| Aspect | Specification |
|---|---|
| Rate Limit | 3 exports/hour. |
| Implementation | Generate PDF snapshot of full dashboard. Use Puppeteer or similar. |
| Tests | Full dashboard PDF, empty data. |

### 19.9 — AI Weekly Insight

| Aspect | Specification |
|---|---|
| Trigger | Edge Function cron, runs weekly (Monday 9 AM IST). |
| Input | Key metrics JSON for the past week per seller. |
| AI | Claude, temperature 0.7, max 2048 tokens. |
| Output | One plain-English insight string, max 2 sentences. |
| Storage | Store in `seller_insights` table. Show on dashboard. |
| Tests | Insight generation, empty data handling, AI timeout fallback. |

### 19.10 — Competitor Benchmarking

| Aspect | Specification |
|---|---|
| Metrics | Seller's metric vs platform average. Anonymized — no individual seller data. |
| Computation | Platform averages cached daily. |
| Display | "Your avg rating is 4.2 vs platform average of 4.0" format. |

---

## DOMAIN 20: Returns & Refunds

### 20.1 — Submit Return Request

**API**: `POST /api/orders/{id}/return`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. Must own order. |
| Rate Limit | 5 requests/day. |
| Eligibility | Order status must be `delivered`. Within 3 days of delivery: `orders.updated_at + 3 days > NOW()`. |
| Input | Reason: `damaged | wrong_item` (required). Images: 1–5 photos (required, JPEG/PNG, max 5MB each). Description (optional, max 500 chars). |
| Status | Initial: `pending`. |
| Notification | Seller notified (in-app + email + push). |
| Tests | Valid return, expired window, missing photos, ineligible order status. |

### 20.2 — Seller Respond to Return

**API**: `PATCH /api/returns/{id}/respond`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. Must own the order. |
| Rate Limit | 10 requests/min. |
| Input | `{ action: "accept" | "dispute", response (required, max 500 chars) }` |
| Accept | Trigger refund to buyer via Razorpay. Set `return_requests.status = 'accepted'`. |
| Dispute | Set status to `disputed`. Auto-escalate to admin dispute queue. |
| Timeout | If seller doesn't respond in 48 hours → auto-escalate to admin. |
| Tests | Accept, dispute, timeout escalation, double response (idempotent). |

---

## DOMAIN 21: Dispute Resolution

### 21.1 — Get Dispute Queue (Admin)

**API**: `GET /api/admin/disputes`

| Aspect | Specification |
|---|---|
| Auth | Admin JWT + 2FA. |
| Pagination | Cursor-based. `?cursor={id}&limit=10`. Default 10. |
| Sorting | Priority by age (oldest first). `?sort=oldest|newest`. |
| Filtering | `?status=open|under_review|resolved|closed`. |
| Response | Dispute with full context: return request, order, buyer/seller info, evidence photos. |

### 21.2 — Resolve Dispute

**API**: `PATCH /api/admin/disputes/{id}/resolve`

| Aspect | Specification |
|---|---|
| Auth | Admin JWT + 2FA. |
| Input | `{ decision: "full_refund|partial_refund|no_refund|warning|suspension", resolution_amount (for partial), admin_notes (required, max 1000 chars) }` |
| Actions | `full_refund` → Razorpay refund for full amount. Deduct from seller's next payout. `partial_refund` → Razorpay refund for `resolution_amount`. `no_refund` → close case, notify buyer. `warning` → increment seller warning count. If 3+ warnings → trigger suspension review. `suspension` → set `profiles.is_active = false`. Cancel all active orders. |
| Audit | Log to `admin_audit_log` with all details. |
| Notifications | Both buyer and seller notified of decision. |
| Tests | Each decision type, partial refund amount, warning count trigger, suspension cascade. |

### 21.3 — SLA Monitoring

| Aspect | Specification |
|---|---|
| Admin SLA | Admin must resolve within 72 hours of escalation. |
| Alert | If dispute is open > 48 hours → alert all admins. If > 72 hours → alert superadmin. |

---

## DOMAIN 22: Admin Panel

### 22.1 — Admin Dashboard

**API**: `GET /api/admin/dashboard`

| Aspect | Specification |
|---|---|
| Auth | Admin JWT + 2FA. |
| Rate Limit | 30 requests/min. |
| Real-time Data | Orders today, active sellers, GMV, open disputes, pending KYC, pending verifications. |
| Charts | Revenue trend (30 days), orders by day, top categories. |
| Cache | 1 min cache. |

### 22.2 — User Management

**API**: `GET /api/admin/users`

| Aspect | Specification |
|---|---|
| Pagination | Offset-based. `?page=1&limit=20`. Max 50. |
| Search | `?q={email|name|store_name}`. Min 2 chars. |
| Filtering | `?role=buyer|seller|corporate`. `?is_active=true|false`. |
| Actions | `PATCH /api/admin/users/{id}/suspend` — set `is_active = false`. `PATCH /api/admin/users/{id}/unsuspend`. Both logged to audit. |

### 22.3 — KYC Review Queue

**API**: `GET /api/admin/kyc-queue`

| Aspect | Specification |
|---|---|
| Pagination | Offset-based. Sorted by submission date (oldest first). |
| Actions | `PATCH /api/admin/kyc/{seller_id}/approve` or `/reject`. |
| On Approve | Set `kyc_status = 'approved'`. Notify seller. Unlock product publishing. |
| On Reject | Set `kyc_status = 'rejected'`. Notify seller with reason. Allow resubmission. |
| Audit | Log all KYC decisions. |

### 22.4 — Review Moderation Queue

**API**: `GET /api/admin/reviews/moderation`

| Aspect | Specification |
|---|---|
| Sources | AI-flagged reviews + seller-flagged reviews. |
| Actions | Approve (publish), Remove (set `is_removed = true`), Warn buyer. |
| Audit | Log all moderation decisions. |

### 22.5 — Admin Team Management

**API**: `GET/POST/DELETE /api/admin/team`

| Aspect | Specification |
|---|---|
| Auth | Superadmin only for create/delete. All admins can view. |
| Invite | See Domain 1.4. |
| Deactivate | Superadmin can deactivate other admin accounts. Cannot deactivate self. |

### 22.6 — Admin Audit Log

**API**: `GET /api/admin/audit-log`

| Aspect | Specification |
|---|---|
| Pagination | Cursor-based. `?cursor={id}&limit=20`. Max 100. |
| Filtering | `?admin_id={id}&action={action}&target_type={type}&date_from={date}&date_to={date}`. |
| Immutable | Audit log entries are append-only. No update or delete. |

---

## DOMAIN 23: AI Integration

### 23.1 — Claude API Wrapper

| Aspect | Specification |
|---|---|
| Client | Singleton `ClaudeClient`. Model: `claude-sonnet-4-20250514`. |
| Rate Limit (Outbound) | Max 50 AI calls/min platform-wide. Queue excess requests. |
| Timeout | 10 seconds per call. If exceeded → return fallback/null. |
| Input Sanitization | Strip HTML, scripts, limit input to 5000 chars. |
| Output Validation | Parse JSON strictly. Validate against expected schema. Reject malformed. |
| Logging | Log every AI call: input (redacted PII), output, tokens used, latency, timestamp. |
| Cost Tracking | Track daily token usage. Alert at 80% of daily budget. Hard-stop at 100%. |
| Fallback | Every AI feature must have a non-AI fallback path. |
| Tests | Valid call, timeout, malformed response, rate limit, budget exceeded. |

### 23.2 — AI Feature: Gift Quiz Interpretation

| Config | Temperature: 0, max tokens: 1024. |
| Fallback | Map answers directly to search filters without AI interpretation. |

### 23.3 — AI Feature: Review Moderation

| Config | Temperature: 0, max tokens: 1024. |
| Fallback | All reviews go to `held_for_review` queue for manual admin review. |

### 23.4 — AI Feature: Review Sentiment Analysis

| Config | Temperature: 0, max tokens: 512. |
| Batch | Process reviews in batches of 20. Run daily via Edge Function. |
| Fallback | Sentiment set to `null` if AI unavailable. |

### 23.5 — AI Feature: Custom Order Assist

| Config | Temperature: 0.7, max tokens: 2048. |
| Fallback | Show buyer's original text without improvement. |

### 23.6 — AI Feature: Search Query Enhancement

| Config | Temperature: 0, max tokens: 512. |
| Input | Natural language query → structured search filters. |
| Fallback | Use raw text as full-text search query. |

### 23.7 — AI Feature: Weekly Analytics Insight

| Config | Temperature: 0.7, max tokens: 2048. |
| Fallback | Show "Insight unavailable this week." |

---

## DOMAIN 24–25: Cross-Cutting Concerns

### 24.1 — Global API Standards

| Aspect | Specification |
|---|---|
| Response Format | All APIs return `{ data, meta, error }`. |
| Error Format | `{ error: { code: string, message: string, details?: any } }` |
| HTTP Status Codes | 200: Success. 201: Created. 400: Bad request / validation error. 401: Unauthorized. 403: Forbidden (wrong role/ownership). 404: Not found. 409: Conflict (duplicate). 429: Rate limit exceeded. 500: Internal server error. |
| Request Tracing | Every request gets a `X-Request-ID` header (UUID). Logged with all errors. |
| CORS | Allow `tinted.in` origins only. No wildcard. |
| Content-Type | Accept and return `application/json` unless file download. |

### 24.2 — Global Rate Limiting Strategy

| Layer | Implementation |
|---|---|
| IP-based | Rate limit by IP for public/unauthenticated endpoints. Use `X-Forwarded-For`. |
| User-based | Rate limit by `auth.uid()` for authenticated endpoints. |
| Implementation | Use Vercel Edge Middleware + Redis (Upstash) for distributed rate limiting. |
| Headers | Return `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` on all responses. |
| 429 Response | `{ error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many requests. Please try again in {seconds} seconds." } }` |

### 24.3 — Global Pagination Standards

| Type | Use Case |
|---|---|
| Cursor-based | All list endpoints where items are added/removed frequently (orders, messages, notifications, reviews, feed). Prevents page drift. |
| Offset-based | Browse pages, search results, admin lists where stable page numbers are needed. |
| Parameters | `cursor` (UUID of last item) + `limit` for cursor-based. `page` (1-indexed) + `limit` for offset-based. |
| Limits | Default: 20. Min: 1. Max: 50 (100 for admin endpoints). |
| Response Meta | Cursor: `{ next_cursor, has_more, total_count? }`. Offset: `{ page, limit, total_count, total_pages }`. |

### 24.4 — Global Input Validation

| Aspect | Specification |
|---|---|
| Library | Use Zod for runtime schema validation on all API inputs. |
| Sanitization | All text inputs: strip HTML tags, trim whitespace, normalize unicode. |
| SQL Injection | Supabase client uses parameterized queries. Never build raw SQL from user input. |
| XSS | Sanitize all text before rendering. Use React's built-in XSS protection. |
| File Uploads | Validate MIME type server-side (not just file extension). Check file magic bytes. |
| Max Payload | 10MB for JSON requests. 100MB for file upload endpoints. |

### 24.5 — Global Caching Strategy

| Layer | Technology | TTL |
|---|---|---|
| CDN/Edge | Vercel Edge Cache | Public pages: 5 min. Static assets: 1 year. |
| API Response | `Cache-Control` headers | SSR pages: `s-maxage=300`. API data: varies by endpoint. |
| Database | Materialized views | Trending products: 1 hour. Analytics aggregates: 15 min. |
| Application | Redis (Upstash) | Session data, rate limits, view count debounce. |

### 24.6 — Global Error Handling

| Aspect | Specification |
|---|---|
| Error Boundary | React Error Boundary wraps all pages. Shows branded error screen. |
| API Errors | All errors caught by middleware. Logged with request ID, user ID, stack trace. |
| External Service Errors | Razorpay, Claude, Resend failures → retry once → if still failing → log, notify admin, return user-friendly error. |
| Monitoring | Track error rates per endpoint. Alert if > 1% error rate in 5 min window. |

### 24.7 — Security Checklist

| Area | Requirement |
|---|---|
| Auth | All non-public endpoints require valid JWT. |
| RLS | Database-level security on all tables. |
| CSRF | SameSite cookies + CSRF tokens for state-changing requests. |
| Encryption | KYC data (PAN, bank account) encrypted at rest. |
| Webhook Security | Razorpay webhooks verified via HMAC-SHA256 signature. |
| Admin 2FA | Mandatory TOTP for all admin accounts. |
| Audit Trail | All admin actions logged immutably. |
| Secrets | All API keys in environment variables. Never in code. |
| File Uploads | MIME type validation, size limits, virus scanning (future). |
| Rate Limiting | All endpoints rate-limited (IP + user-based). |

### 24.8 — Database Indexing Strategy

| Table | Index | Type |
|---|---|---|
| `products` | `(seller_id)` | B-tree |
| `products` | `(category)` | B-tree |
| `products` | `(price)` | B-tree |
| `products` | `ts_vector(title, description)` | GIN (full-text search) |
| `products` | `(occasion_tags)` | GIN (array) |
| `products` | `(is_published, is_archived)` | B-tree (partial: published only) |
| `orders` | `(buyer_id, created_at DESC)` | B-tree |
| `orders` | `(seller_id, status)` | B-tree |
| `messages` | `(chat_id, created_at DESC)` | B-tree |
| `notifications` | `(user_id, is_read, created_at DESC)` | B-tree |
| `product_reviews` | `(product_id, created_at DESC)` | B-tree |
| `vendor_reviews` | `(seller_id, created_at DESC)` | B-tree |
| `seller_profiles` | `(store_slug)` | Unique B-tree |
| `search_logs` | `(created_at)` | B-tree (for cleanup) |
| `wishlists` | `(buyer_id)` | B-tree |
| `cart_items` | `(buyer_id)` | B-tree |

### 24.9 — Background Jobs (Edge Functions)

| Job | Schedule | Description |
|---|---|---|
| Trending recomputation | Hourly | Recompute top 100 trending products. |
| Verification expiry check | Daily 00:00 IST | Deactivate expired verification badges. |
| Auto-cancel custom orders | Hourly | Cancel accepted orders not paid within 48h. |
| Auto-complete orders | Daily 06:00 IST | Mark delivered orders as completed after 7 days. |
| Return request timeout | Hourly | Escalate return requests with no seller response after 48h. |
| Custom request expiry | Daily | Close custom requests past 30-day expiry. |
| Payout processing | Daily 10:00 IST | Process eligible payouts (T+2 business days). |
| AI weekly insight | Weekly Mon 09:00 IST | Generate seller analytics insights. |
| AI review sentiment | Daily 02:00 IST | Batch process review sentiments. |
| Notify-me stock alerts | On stock change | Send emails to subscribers when product back in stock. |
| Search log cleanup | Weekly | Archive logs older than 90 days. |
| Dispute SLA alerts | Hourly | Alert admins for disputes approaching 72h SLA. |

### 24.10 — Testing Strategy

| Type | Coverage Target | Tools |
|---|---|---|
| Unit Tests | All domain services, value objects, validation logic. 90%+ coverage. | Jest / Vitest |
| Integration Tests | All API routes. DB operations via Supabase test client. | Vitest + Supabase local |
| E2E Tests | Critical user flows: signup, browse, add to cart, checkout, order lifecycle. | Playwright |
| Load Tests | Search, feed, checkout under 1000 concurrent users. | k6 |
| Security Tests | SQL injection, XSS, CSRF, auth bypass, RLS violations. | Manual + OWASP ZAP |

---

## SUMMARY: Total API Endpoints Count

| Domain | Endpoints |
|---|---|
| Auth | 6 |
| Buyer Onboarding | 2 |
| Seller Onboarding & KYC | 4 |
| Corporate Onboarding | 1 |
| Seller Profile & Storefront | 5 |
| Products & Listings | 8 |
| Discovery, Feed & Search | 5 |
| Gift Quiz | 1 |
| Cart & Checkout | 6 |
| Orders | 10 |
| Payments | 2 |
| Seller Payouts | 2 |
| Chat & Messaging | 5 |
| Reviews & Ratings | 6 |
| Notifications | 4 |
| Wishlist & Gift Lists | 6 |
| Corporate Gifting | 2 |
| Collections | 5 |
| Seller Analytics | 4 |
| Returns & Refunds | 2 |
| Dispute Resolution | 2 |
| Admin Panel | 8 |
| **TOTAL** | **~96 endpoints** |

---

## PRIORITY ORDER (Suggested Build Sequence)

| Phase | Domains | Rationale |
|---|---|---|
| **P0 — Foundation** | Auth (1), Buyer Onboarding (2), Seller Onboarding (3), Products (6) | Cannot do anything without users and products. |
| **P1 — Core Commerce** | Discovery & Search (7), Cart (9), Payments (11), Orders (10) | Core buy/sell loop. |
| **P2 — Communication** | Chat (13), Notifications (15) | Buyer-seller interaction. |
| **P3 — Trust & Quality** | Reviews (14), Returns (20), Disputes (21) | Marketplace trust. |
| **P4 — Growth** | Wishlist (16), Collections (18), Gift Quiz (8), Corporate (4, 17) | Engagement & expansion. |
| **P5 — Intelligence** | Analytics (19), AI (23), Payouts (12) | Business intelligence. |
| **P6 — Operations** | Admin Panel (22) | Internal tooling (build incrementally alongside other phases). |
