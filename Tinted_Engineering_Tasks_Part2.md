# TINTED — Engineering Task Breakdown (Part 2 of 3)
## Domains 9–17: Cart, Orders, Payments, Payouts, Chat, Reviews, Notifications, Wishlist, Corporate

---

## DOMAIN 9: Cart & Checkout

### 9.1 — Add to Cart

**API**: `POST /api/cart/items`

| Aspect | Specification |
|---|---|
| Auth | Buyer or Corporate JWT. Sellers blocked (403). |
| Rate Limit | 30 requests/min per user. |
| Input | `{ product_id, variant_id (optional), quantity (default 1) }` |
| Validation | Product must exist and `is_published = true`. Product must NOT be `out_of_stock`. Product must NOT be `made_to_order` (MTO goes through Request to Order). `quantity >= product.min_order_qty`. `quantity <= 99`. Variant must belong to the product if provided. |
| Duplicate | If same `(buyer_id, product_id, variant_id)` exists → increment quantity instead of new row. Return existing cart item with updated quantity. |
| Seller Block | If `auth.user.role = 'seller'` → 403 "Sellers cannot add products to cart." |
| Optimistic UI | Frontend updates badge immediately. Server confirms. If server fails → rollback badge. |
| Response | `{ data: CartItem, meta: { cart_count: number } }` |
| Tests | Add new item, duplicate add (quantity increment), out-of-stock, MTO product, seller attempt, variant validation, MOQ enforcement. |

### 9.2 — Get Cart

**API**: `GET /api/cart`

| Aspect | Specification |
|---|---|
| Auth | Buyer/Corporate JWT. |
| Rate Limit | 30 requests/min. |
| Response | `{ data: CartItemWithProduct[], meta: { total_items, total_amount, seller_groups: SellerGroup[] } }` |
| Stale Item Check | For each cart item, verify product is still published and in stock. Mark stale items with `is_available: false`. |
| Grouping | Group items by `seller_id` for checkout preview. |
| Tests | Empty cart, cart with items, stale items, multi-seller cart. |

### 9.3 — Update Cart Item Quantity

**API**: `PATCH /api/cart/items/{id}`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. Must own the cart item. |
| Rate Limit | 30 requests/min. |
| Validation | `quantity >= product.min_order_qty`. `quantity <= 99`. |
| Tests | Increment, decrement, below MOQ, above max. |

### 9.4 — Remove from Cart

**API**: `DELETE /api/cart/items/{id}`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. Must own the cart item. |
| Rate Limit | 30 requests/min. |
| Optimistic | Frontend removes immediately. Server confirms. |
| Tests | Remove single item, remove last item (empty cart). |

### 9.5 — Proceed to Checkout

**API**: `POST /api/checkout/session`

| Aspect | Specification |
|---|---|
| Auth | Buyer/Corporate JWT. |
| Rate Limit | 5 requests/min per user. |
| Pre-checks | Cart must not be empty. All items must be available (published + in stock). Address must be selected. |
| Seller Grouping | Split cart by `seller_id`. Each group → one order. |
| Price Lock | Snapshot prices at checkout time. If prices changed since add-to-cart → show warning and updated total. |
| Checkout Session | Generate `checkout_session_id` (UUID). Store in session table with 30 min TTL. |
| Gift Options | Per seller group: gift message (max 200 chars), gift wrapping toggle (only if any product in group has `gift_wrap_available`), note to seller (max 300 chars). |
| Price Breakdown | Per group: subtotal + shipping + gift wrap. Grand total across all groups. Platform fee (1%) computed but not shown to buyer. |
| Response | `{ session_id, seller_groups: GroupSummary[], total_amount, address }` |
| Tests | Single-seller checkout, multi-seller checkout, empty cart, stale items, price change detection. |

### 9.6 — Saved Addresses CRUD

**API**: `GET/POST/PUT/DELETE /api/addresses`

| Aspect | Specification |
|---|---|
| Auth | Any authenticated user. |
| Rate Limit | 20 requests/min. |
| Limit | Max 4 addresses per user. Return 400 on 5th attempt. |
| Validation | Label (required, max 50 chars). Line1 (required, max 200 chars). Line2 (optional, max 200 chars). City (required, max 100 chars). State (required, max 100 chars). Pincode (required, exactly 6 digits, validate against Indian pincode format). |
| Default Address | Only one `is_default = true` per user. Setting new default → unset old default in same transaction. |
| Delete Protection | Cannot delete address referenced by active orders (`pending`, `paid`, `processing`, `shipped`). |
| Tests | CRUD operations, max limit, pincode validation, default toggle, delete with active orders. |

---

## DOMAIN 10: Orders

### 10.1 — Place Direct Order (via Webhook)

**Internal**: Called by `HandlePaymentWebhook` use case.

| Aspect | Specification |
|---|---|
| Trigger | Razorpay `payment.captured` webhook only. |
| Atomicity | All orders in checkout session created in single DB transaction. |
| Per-Order Fields | `buyer_id`, `seller_id`, `product_id`, `variant_id`, `quantity`, `unit_price` (snapshot), `total_price`, `shipping_cost`, `gift_wrap_cost`, `platform_fee` (1%), `gift_message`, `note_to_seller`, `personalisation_details`, `address_id`, `checkout_session_id`. |
| Status | Initial: `paid`. |
| Post-Creation | Clear buyer's cart. Send confirmation email. Notify each seller (in-app + email + push). |
| Idempotency | Check if orders for this `checkout_session_id` already exist. If yes → skip (prevent double-create). |
| Tests | Single order, multi-seller orders, idempotency, cart clearing, notification dispatch. |

### 10.2 — Order Status Transitions

**API**: `PATCH /api/orders/{id}/status`

| Aspect | Specification |
|---|---|
| Auth | Role-based. See transition table below. |
| Rate Limit | 10 requests/min per user. |

**Status Transition Rules:**

| From | To | Who | Validation |
|---|---|---|---|
| `paid` | `processing` | Seller | Seller must own order. |
| `processing` | `shipped` | Seller | Requires `tracking_url`. Optional `estimated_delivery_date`. |
| `shipped` | `delivered` | Buyer | Buyer must own order. |
| `delivered` | `completed` | System | Auto after 7 days if no return request. |
| `paid` | `cancelled` | Buyer | Within 2-hour window only. Check `created_at + 2 hours > NOW()`. |
| `delivered` | `return_requested` | Buyer | Within 3 days of delivery. |
| `return_requested` | `refunded` | Admin/System | After return approved. |

| Aspect | Specification |
|---|---|
| Invalid Transition | Return 400 with "Invalid status transition from {current} to {requested}." |
| Notification | Every status change triggers notification to the other party. |
| Audit | Log every status change with `user_id`, `old_status`, `new_status`, `timestamp`. |
| Tests | Every valid transition, every invalid transition, 2-hour cancellation window, auto-complete after 7 days. |

### 10.3 — Cancel Order

**API**: `POST /api/orders/{id}/cancel`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. Must own order. |
| Rate Limit | 5 requests/min. |
| Window | Only within 2 hours of order creation. `orders.created_at + INTERVAL '2 hours' > NOW()`. |
| After Window | Return 400: "Cancellation window has passed. Please raise a dispute if needed." |
| Refund | Trigger Razorpay refund API for the cancelled order's amount. |
| Fields | Set `cancelled_at`, `cancellation_reason` (required, max 500 chars). |
| Notification | Seller notified of cancellation. |
| Tests | Cancel within window, cancel after window, refund trigger, notification. |

### 10.4 — Submit Custom Order Request (Broadcast)

**API**: `POST /api/custom-requests`

| Aspect | Specification |
|---|---|
| Auth | Buyer/Corporate JWT. |
| Rate Limit | 5 requests/day per user. |
| Input | Title (required, max 100 chars). Category (from fixed list). Description (required, max 500 chars, sanitize). Budget min/max (optional, INR, > 0). Deadline (optional, must be future date). Reference images (optional, max 3, max 5MB each, JPEG/PNG). |
| Expiry | Auto-set `expires_at = created_at + 30 days`. |
| Broadcast | Notify all verified sellers whose `specialization_tags` overlap with the request category. |
| Response | `{ data: CustomRequest, meta: { broadcast_count: number } }` |
| Tests | Valid submission, missing required fields, image upload, broadcast to verified sellers, expiry calculation. |

### 10.5 — Respond to Custom Request (Seller)

**API**: `POST /api/custom-requests/{id}/respond`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. Must be verified (`is_verified = true`). |
| Rate Limit | 10 responses/day per seller. |
| Verification Gate | Non-verified → 403 "Get verified to respond to custom requests." |
| Action | Creates a new chat thread between seller and buyer, with request context pinned. |
| Duplicate | Seller can only respond once per request. Check existing chat with same context. |
| Increment | Increment `custom_order_requests.response_count`. |
| Tests | Verified seller respond, non-verified blocked, duplicate response, chat creation. |

### 10.6 — Submit Bulk Enquiry

**API**: `POST /api/bulk-enquiries`

| Aspect | Specification |
|---|---|
| Auth | Buyer/Corporate JWT. |
| Rate Limit | 3 requests/day per user. |
| Input | Product reference (optional). Category (required). Quantity (required, > 0). Budget per unit (optional). Deadline (optional, future date). Branding requirements (optional, max 500 chars). Notes (optional, max 1000 chars). |
| Broadcast | Notify all verified, bulk-ready (`is_bulk_ready = true`) sellers in matching category. |
| Tests | Valid submission, broadcast targeting, non-bulk-ready sellers excluded. |

### 10.7 — Get Order History (Buyer)

**API**: `GET /api/orders`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. |
| Pagination | Cursor-based. `?cursor={last_order_id}&limit=10`. Max 30. Default 10. |
| Filtering | `?status={status}` — validate against allowed statuses. `?type={order_type}`. |
| Sorting | `?sort=newest|oldest`. Default: newest. |
| Response | `{ data: OrderSummary[], meta: { next_cursor, has_more } }` |
| Tests | Pagination, status filter, empty history, multi-type orders. |

### 10.8 — Get Order Detail

**API**: `GET /api/orders/{id}`

| Aspect | Specification |
|---|---|
| Auth | Buyer or Seller JWT. Must be a participant. |
| Response | Full order with product details, variant, address, status timeline, tracking URL, gift message. |
| Seller View | Seller sees buyer's address, personalisation details, note to seller. |
| Buyer View | Buyer sees tracking URL, estimated delivery, seller info. |
| Tests | Buyer view, seller view, non-participant blocked. |

### 10.9 — Seller Order Management

**API**: `GET /api/dashboard/orders`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. |
| Pagination | Cursor-based. `?cursor={id}&limit=15`. Max 50. Default 15. |
| Filtering | `?status={status}&type={type}&date_from={date}&date_to={date}`. |
| Sorting | `?sort=newest|oldest|amount_asc|amount_desc`. |
| Tests | Filter by status, date range, pagination, empty results. |

### 10.10 — Auto-Cancel Expired Custom Orders

| Aspect | Specification |
|---|---|
| Implementation | Edge Function cron, runs every hour. |
| Logic | Find orders with `status = 'accepted'` and `updated_at + 48 hours < NOW()`. Set status to `cancelled`. Notify both buyer and seller. |
| Tests | Order expires after 48h, order paid before 48h (not cancelled). |

---

## DOMAIN 11: Payments

### 11.1 — Create Razorpay Order

**API**: `POST /api/payments/create-order`

| Aspect | Specification |
|---|---|
| Auth | Buyer/Corporate JWT. |
| Rate Limit | 5 requests/min per user. |
| Input | `{ checkout_session_id, amount_paise, currency: "INR" }` |
| Validation | `amount_paise > 0`. `amount_paise` matches computed cart total (server re-computes to prevent tampering). Currency must be "INR". Checkout session must be valid and not expired (30 min TTL). |
| Razorpay Call | Create order via Razorpay Orders API. |
| Response | `{ razorpay_order_id, amount_paise, currency, key_id }` |
| Security | Never expose `key_secret`. Only return `key_id`. |
| Tests | Valid creation, amount mismatch, expired session, Razorpay API failure. |

### 11.2 — Handle Payment Webhook

**API**: `POST /api/webhooks/razorpay`

| Aspect | Specification |
|---|---|
| Auth | NO auth middleware. Signature verification only. |
| Rate Limit | None (Razorpay controls delivery). |
| Signature Verification | HMAC-SHA256 using `X-Razorpay-Signature` header and webhook secret. Invalid → 400 + security alert log. |
| Events | `payment.captured` → create orders atomically, clear cart, send emails. `payment.failed` → log failure, notify buyer. `refund.processed` → update order status to `refunded`. |
| Idempotency | Check `payments.razorpay_payment_id`. If exists → skip (prevent double processing). |
| Response | Always return 200 to Razorpay (even on internal errors, log and retry internally). |
| Tests | Valid signature, invalid signature, payment captured, payment failed, duplicate webhook, refund processed. |

### 11.3 — Platform Commission

| Aspect | Specification |
|---|---|
| Rate | 1% of `total_price`. |
| Computation | `platform_fee = ROUND(total_price * 0.01, 2)`. |
| Storage | Stored on each order in `orders.platform_fee`. |
| Tests | Commission calculation for various amounts, rounding edge cases. |

---

## DOMAIN 12: Seller Payouts

### 12.1 — Process Payout

**Internal**: Edge Function triggered on order `delivered` status.

| Aspect | Specification |
|---|---|
| Trigger | Order status → `delivered`. |
| Delay | T+2 business days. Edge Function cron checks daily for eligible payouts. |
| Calculation | `net_amount = gross_amount - platform_fee`. |
| Method | Bank transfer (NEFT) via Razorpay Route or Cashfree. |
| Status Flow | `pending → processing → paid / failed`. |
| Failed Payout | Log reason. Notify seller. Notify admin. Retry once after 24 hours. |
| Hold | If order has open dispute or return request → set payout to `on_hold`. Release when resolved. |
| Tests | Normal payout, failed bank transfer, retry, hold for dispute, business day calculation. |

### 12.2 — Seller Payout Dashboard

**API**: `GET /api/dashboard/payouts`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. |
| Pagination | Cursor-based. `?cursor={id}&limit=10`. Max 30. |
| Filtering | `?status={status}&date_from={date}&date_to={date}`. |
| Summary | Include aggregate: total earned, total pending, total paid, total on hold. |
| Tests | Pagination, status filter, summary calculation. |

---

## DOMAIN 13: Chat & Messaging

### 13.1 — Start Chat / Get or Create Chat

**API**: `POST /api/chats`

| Aspect | Specification |
|---|---|
| Auth | Any authenticated user. |
| Rate Limit | 20 chats/hour per user. |
| Input | `{ participant_id, chat_type, context_id (optional) }` |
| Deterministic ID | Generate from sorted participant UUIDs + chat_type + context_id. Same inputs → same chat. |
| Self-Chat Block | Cannot create chat with yourself. 400 error. |
| Response | `{ data: Chat, meta: { is_new: boolean } }` |
| Tests | New chat, existing chat retrieval, self-chat block, with context, without context. |

### 13.2 — Send Message

**API**: `POST /api/chats/{chatId}/messages`

| Aspect | Specification |
|---|---|
| Auth | Must be a participant of the chat. |
| Rate Limit | 30 messages/min per user. 200 messages/hour. |
| Message Types | `text` (max 2000 chars), `image` (JPEG/PNG, max 10MB), `video` (MP4/MOV, max 50MB), `pdf` (max 20MB). |
| Text Sanitization | Strip HTML/scripts. Trim whitespace. Reject empty messages. |
| Media Upload | Upload to `chat-media/{chat_id}/{message_id}/`. Validate MIME type server-side. |
| Realtime | Insert triggers Supabase Realtime broadcast to other participant. |
| Unread Count | Increment `unread_count` for the recipient participant column. |
| Update Last Message | Update `chats.last_message` and `chats.last_message_at`. |
| Tests | Text message, image upload, video upload, PDF upload, oversized file, rate limit, realtime delivery. |

### 13.3 — Get Chat History

**API**: `GET /api/chats/{chatId}/messages`

| Aspect | Specification |
|---|---|
| Auth | Must be a participant. |
| Pagination | Cursor-based (reverse chronological). `?cursor={message_id}&limit=30`. Max 50. Default 30. |
| Response | `{ data: Message[], meta: { next_cursor, has_more } }` |
| Context Card | If chat has `context_id`, include the request/enquiry/order details as first element. |
| Tests | Pagination, empty chat, context card inclusion. |

### 13.4 — Mark Messages as Read

**API**: `POST /api/chats/{chatId}/read`

| Aspect | Specification |
|---|---|
| Auth | Must be a participant. |
| Action | Set `unread_count` to 0 for the current user's participant column. Mark all messages as `is_read_by_recipient = true` where sender is the other participant. |
| Tests | Mark read, already read (idempotent), unread count reset. |

### 13.5 — Get All Chats (Inbox)

**API**: `GET /api/chats`

| Aspect | Specification |
|---|---|
| Auth | Authenticated user. |
| Pagination | Cursor-based. `?cursor={last_message_at}&limit=20`. Max 50. Default 20. |
| Sorting | By `last_message_at DESC`. Most recent conversation first. |
| Response | `{ data: ChatPreview[], meta: { next_cursor, has_more, total_unread } }` |
| ChatPreview | Partner avatar, name, last message preview (truncated 50 chars), timestamp, unread count, chat type. |
| Tests | Empty inbox, multiple chats sorted, unread counts, pagination. |

---

## DOMAIN 14: Reviews & Ratings

### 14.1 — Submit Product Review

**API**: `POST /api/products/{id}/reviews`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. |
| Rate Limit | 5 reviews/day per user. |
| Eligibility | Buyer must have a `delivered` or `completed` order for this product. Query `orders` table. |
| One Per Order | One product review per `(buyer_id, product_id, order_id)`. Check unique constraint. |
| Time Window | Only within 60 days of delivery. `orders.updated_at + 60 days > NOW()` where status = `delivered`. |
| Input | `{ order_id, rating (1-5, integer), comment (required, 1-1000 chars), images (optional, max 3, JPEG/PNG, max 5MB each) }` |
| AI Moderation | Send comment to Claude for screening. Flags: hate_speech, profanity, personal_info. |
| AI Result | `approved` → publish immediately. `flagged` → hide, add to admin queue. `held_for_review` → hide, add to admin queue. |
| Update Product | Recompute `products.avg_rating` and `products.review_count`. |
| Notification | Seller notified of new review (in-app + email). |
| Tests | Valid review, ineligible buyer, duplicate review, expired window, AI flagged, rating recomputation. |

### 14.2 — Submit Vendor Review

**API**: `POST /api/sellers/{id}/reviews`

Same as product review but against `seller_id` instead of `product_id`. Stored in `vendor_reviews`.

### 14.3 — Edit Review

**API**: `PUT /api/reviews/{id}`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. Must own the review. |
| Edit Window | Within 14 days of original submission. |
| Re-moderation | Edited reviews go through AI moderation again. |
| Tests | Edit within window, edit after window, re-moderation trigger. |

### 14.4 — Seller Reply to Review

**API**: `POST /api/reviews/{id}/reply`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. Must own the product/be the vendor reviewed. |
| Rate Limit | 20 replies/day. |
| One Reply | One reply per review. 400 if already replied. |
| Edit Window | Seller can edit reply within 7 days. |
| Input | `{ reply (required, max 1000 chars) }` |
| Notification | Buyer notified of seller reply. |
| Tests | Reply, duplicate reply, edit within 7 days, edit after 7 days. |

### 14.5 — Flag Review

**API**: `POST /api/reviews/{id}/flag`

| Aspect | Specification |
|---|---|
| Auth | Seller JWT. |
| Rate Limit | 10 flags/day per seller. |
| Input | `{ reason (required, max 500 chars) }` |
| Action | Set `is_flagged = true`. Add to admin moderation queue. |
| Tests | Flag, duplicate flag (idempotent), admin queue entry. |

### 14.6 — Get Product Reviews

**API**: `GET /api/products/{id}/reviews`

| Aspect | Specification |
|---|---|
| Pagination | Cursor-based. `?cursor={id}&limit=10`. Max 30. Default 10. |
| Filtering | `?rating=5|4|3|2|1`. |
| Sorting | `?sort=newest|oldest|highest|lowest`. Default: newest. |
| Response | `{ data: Review[], meta: { next_cursor, has_more, total_count, avg_rating, star_distribution: {1: n, 2: n, 3: n, 4: n, 5: n} } }` |
| Excluded | `is_removed = true` reviews never shown. `is_flagged` reviews shown unless admin removed. |
| Tests | Pagination, rating filter, star distribution, removed reviews excluded. |

---

## DOMAIN 15: Notifications

### 15.1 — Get Notifications

**API**: `GET /api/notifications`

| Aspect | Specification |
|---|---|
| Auth | Authenticated user. |
| Pagination | Cursor-based. `?cursor={id}&limit=20`. Max 50. Default 20. |
| Filtering | `?is_read=true|false`. `?type={notification_type}`. |
| Response | `{ data: Notification[], meta: { next_cursor, has_more, unread_count } }` |
| Realtime | Subscribe to Supabase Realtime on `notifications` table for live updates. |
| Tests | Pagination, unread filter, realtime new notification. |

### 15.2 — Mark as Read

**API**: `PATCH /api/notifications/{id}/read` or `PATCH /api/notifications/read-all`

| Aspect | Specification |
|---|---|
| Auth | Authenticated user. Must own notification. |
| Bulk | `read-all` marks all unread as read in one query. |
| Tests | Single read, read-all, already read (idempotent). |

### 15.3 — Notification Dispatch (Internal)

| Channel | Implementation |
|---|---|
| In-App | Insert into `notifications` table. Supabase Realtime pushes to client. |
| Email | Send via Resend API. Rate limit: 100 emails/day per user. |
| Web Push | Send via Web Push API. Only if user granted browser permission. |

### 15.4 — Clear / Dismiss Notifications

**API**: `DELETE /api/notifications/{id}` or `DELETE /api/notifications/all`

| Aspect | Specification |
|---|---|
| Auth | Authenticated user. |
| Hard Delete | Permanently remove from DB. |
| Rate Limit | 10 requests/min. |

---

## DOMAIN 16: Wishlist & Gift Lists

### 16.1 — Create Wishlist

**API**: `POST /api/wishlists`

| Aspect | Specification |
|---|---|
| Auth | Buyer/Corporate JWT. |
| Rate Limit | 10 wishlists/day. |
| Input | `{ name (required, max 60 chars) }` |
| Default | "Saved Items" wishlist auto-created on account creation. Cannot be deleted. |
| Limit | Max 50 wishlists per user. |
| Tests | Create, max limit, duplicate name allowed, default wishlist exists. |

### 16.2 — Add to Wishlist

**API**: `POST /api/wishlists/{id}/items`

| Aspect | Specification |
|---|---|
| Auth | Buyer JWT. Must own wishlist. |
| Rate Limit | 30 requests/min. |
| Input | `{ product_id }` |
| Duplicate | Unique constraint on `(wishlist_id, product_id)`. Return 409 if duplicate. |
| Limit | Max 200 items per wishlist. |
| Tests | Add, duplicate, max limit, product doesn't exist. |

### 16.3 — Remove from Wishlist

**API**: `DELETE /api/wishlists/{id}/items/{product_id}`

### 16.4 — Move to Cart

**API**: `POST /api/wishlists/{id}/items/{product_id}/move-to-cart`

| Aspect | Specification |
|---|---|
| Action | Add to cart + remove from wishlist in one transaction. |
| Availability | If product is out of stock or unpublished → 400 "Item is no longer available." |

### 16.5 — Make Wishlist Public (Gift List)

**API**: `PATCH /api/wishlists/{id}/visibility`

| Aspect | Specification |
|---|---|
| Input | `{ is_public: boolean }` |
| Share Token | Generate UUID token when `is_public = true`. Store in `wishlists.share_token`. |
| URL | `tinted.in/giftlist/{share_token}` |
| Unpublish | Setting `is_public = false` → token still exists but link returns 404. |

### 16.6 — View Public Gift List

**API**: `GET /api/giftlist/{token}`

| Aspect | Specification |
|---|---|
| Auth | Public — no auth. |
| Rate Limit | 60 requests/min per IP. |
| SSR | Server-side rendered for social sharing (OG tags). |
| Response | Wishlist name, items with product cards. Each product links to purchase page. |
| Tests | Valid token, invalid token (404), unpublished list (404). |

---

## DOMAIN 17: Corporate Gifting

### 17.1 — Corporate Gifting Landing Page

**API**: `GET /api/corporate/browse`

| Aspect | Specification |
|---|---|
| Auth | Public page. Corporate features unlocked for corporate role. |
| Pagination | Same as search. Offset-based, limit 20. |
| Browse Dimensions | By occasion, by recipient, by price per unit, by product type. |
| Filters | `accepts_branding=true`, `is_bulk_ready=true` (seller filter). |
| SSR | Server-side rendered for SEO. |
| Tests | Browse by each dimension, filter by branding, filter by bulk-ready. |

### 17.2 — GST Invoice Generation

| Aspect | Specification |
|---|---|
| Trigger | Auto-generated for corporate buyers with GST number on profile. |
| Format | PDF with GST-compliant fields: GSTIN, HSN codes, tax breakdown. |
| Storage | `invoices/{order_id}/invoice.pdf` in Supabase Storage. |
| Access | Available from order history page. Signed URL, valid 60 min. |
| Tests | Invoice with GST, buyer without GST (no invoice), download link. |

---

*Continued in Part 3 →*
