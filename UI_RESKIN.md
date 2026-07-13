
Implementation Plan — Tinted UI/UX Complete Redesign
User Review Required

[!IMPORTANT]

Design System: Midnight Indigo (#212842) + Vanilla Cream (#F0E7D5) + Terracotta Gold (#C4883A). Fully applied via shadcn/ui CSS variable theming — no new component library installs.
Typography: Playfair Display (headings) + DM Sans (body) + JetBrains Mono (codes/amounts). Loaded via next/font/google.
Auth Separation: Buyers use /login + /signup. Sellers use /artisan/login + /artisan/signup. Admins use /admin/login. Role Selection page eliminated — role is implicit from entry URL.
Mobile-Web-First: Every page designed for mobile viewport first, progressively enhanced for tablet and desktop.
Middleware: Existing src/middleware.ts updated to handle new URL structure — /artisan/* routes protected for seller role, admin routes protected by role check only.



Phase 0 — Design System Foundation
0.1 CSS Variables & Theming
[MODIFY] src/app/globals.css
Complete replacement of current CSS variables:
css@layer base {
  :root {
    /* Core Palette */
    --background: 39 47% 89%;           /* #F0E7D5 Vanilla Cream */
    --foreground: 228 34% 18%;          /* #212842 Midnight Indigo */

    /* Surface hierarchy */
    --surface-1: 39 47% 89%;            /* Page background */
    --surface-2: 36 35% 85%;            /* Card background #E8DDD0 */
    --surface-3: 34 28% 80%;            /* Elevated card #DDD0BF */

    /* Primary — Midnight Indigo */
    --primary: 228 34% 18%;             /* #212842 */
    --primary-light: 228 34% 26%;       /* #2D3659 hover */
    --primary-foreground: 39 47% 89%;   /* Cream text on indigo */

    /* Accent — Terracotta Gold */
    --accent: 33 54% 49%;               /* #C4883A */
    --accent-hover: 33 54% 41%;         /* #A8722E */
    --accent-foreground: 39 47% 89%;    /* Cream text on terracotta */

    /* Text */
    --text-primary: 228 34% 18%;        /* Indigo */
    --text-secondary: 228 15% 43%;      /* #5C6480 muted */
    --text-tertiary: 228 10% 60%;       /* Even more muted */

    /* Semantic */
    --success: 150 47% 33%;             /* #2D7A4F */
    --error: 4 64% 46%;                 /* #C0392B */
    --warning: 36 91% 44%;              /* #D4840A */

    /* Border */
    --border: 36 28% 77%;               /* #D4C9B8 warm grey */
    --ring: 33 54% 49%;                 /* Terracotta focus ring */

    /* shadcn/ui mappings */
    --card: var(--surface-2);
    --card-foreground: var(--foreground);
    --popover: var(--surface-2);
    --popover-foreground: var(--foreground);
    --secondary: var(--surface-3);
    --secondary-foreground: var(--foreground);
    --muted: var(--surface-3);
    --muted-foreground: var(--text-secondary);
    --destructive: var(--error);
    --input: var(--surface-2);
    --radius: 0.75rem;
  }

  /* Seller Portal overrides — dark sidebar context */
  [data-theme="seller"] {
    --background: 228 34% 12%;
    --surface-2: 228 34% 16%;
    --foreground: 39 47% 89%;
    --border: 228 34% 22%;
  }

  /* Admin Portal overrides */
  [data-theme="admin"] {
    --background: 228 34% 10%;
    --surface-2: 228 34% 14%;
    --foreground: 39 47% 89%;
    --border: 228 34% 20%;
  }
}
0.2 Typography
[MODIFY] src/app/layout.tsx
typescriptimport { Playfair_Display, DM_Sans, JetBrains_Mono } from 'next/font/google';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-heading',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});
[MODIFY] tailwind.config.ts
typescriptfontFamily: {
  heading: ['var(--font-heading)', 'Georgia', 'serif'],
  body: ['var(--font-body)', 'system-ui', 'sans-serif'],
  mono: ['var(--font-mono)', 'monospace'],
},
0.3 Global Component Tokens
[MODIFY] src/presentation/components/ui/button.tsx
Update shadcn button variants:

default: Terracotta Gold background, cream text
primary: Midnight Indigo background, cream text
outline: Indigo border, indigo text, cream bg
ghost: Transparent, indigo text, cream hover
destructive: Error red

[NEW] src/presentation/components/ui/typography.tsx
Reusable typography components:

<H1> — Playfair Display, 2.5rem mobile / 4rem desktop
<H2> — Playfair Display, 2rem mobile / 3rem desktop
<H3> — Playfair Display, 1.5rem mobile / 2rem desktop
<Body> — DM Sans, 1rem, text-secondary
<Label> — DM Sans, 0.875rem, uppercase tracking-wide
<Amount> — JetBrains Mono, indigo, for prices/IDs

[NEW] src/presentation/components/ui/page-wrapper.tsx
Standard page wrapper with consistent padding:

Mobile: px-4 py-6
Tablet: px-6 py-8
Desktop: px-8 py-10 max-w-7xl mx-auto


Phase 1 — Middleware Updates
[MODIFY] src/middleware.ts
Key changes to support new URL structure:
typescriptconst BUYER_AUTH_ROUTES = ['/login', '/signup'];
const SELLER_AUTH_ROUTES = ['/artisan/login', '/artisan/signup'];
const ADMIN_AUTH_ROUTES = ['/admin/login', '/admin/signup'];
const SELLER_PORTAL_ROUTES = ['/dashboard'];
const ADMIN_PORTAL_ROUTES = ['/admin'];

// Cross-role redirect guards:
// Seller hitting /login → redirect to /artisan/login
// Buyer hitting /dashboard → redirect to /
// Admin hitting /login → redirect to /admin/login

// Seller route protection:
// /dashboard/* → role === 'seller' required
// /artisan/login → if already seller + onboarded → /dashboard

// Admin route protection:
// /admin/* → role === 'admin' required, else redirect to /
// /admin/signup → blocked unless valid invite code session exists

// Role-aware post-login redirects:
// seller → /dashboard
// buyer → / or redirect param
// admin → /admin
// corporate → /corporate/dashboard

Phase 2 — Authentication Pages
2.1 Buyer Auth
[MODIFY] src/app/(auth)/login/page.tsx
Complete redesign:

Split layout on desktop: left panel — Midnight Indigo background, Tinted logo in cream, tagline in Playfair Display, artisan product imagery
Right panel: Vanilla Cream, login form
Mobile: full-screen cream, logo top center, form below
Fields: Email, Password
"Forgot password?" link below password field
Divider: "or continue with"
Google OAuth button
Bottom: "New to Tinted? [Create account]" → /signup
NO mention of selling anywhere on this page

[MODIFY] src/app/(auth)/signup/page.tsx

Same split layout as login
Fields: Full Name, Email, Password, Confirm Password
"By signing up you agree to our Terms" checkbox
Google OAuth option
Bottom: "Already have an account? [Sign in]" → /login
NO role selection — this page is buyer-only

[MODIFY] src/app/(auth)/forgot-password/page.tsx

Minimal centered card on Vanilla Cream
Email field + "Send reset link" button
Back to login link

2.2 Seller Auth
[NEW] src/app/artisan/login/page.tsx

Split layout: left panel — Midnight Indigo, "Welcome back, Artisan" in Playfair Display, artisan workshop imagery
Right panel: slightly darker cream than buyer login to differentiate visually
Fields: Email, Password
"Forgot password?" link
Google OAuth
Bottom: "New to Tinted? [Apply to sell]" → /artisan/signup
Quiet link: "Shopping instead? [Visit marketplace]" → /

[NEW] src/app/artisan/signup/page.tsx

3-step form with progress indicator at top:

Step 1: Personal details (Name, Email, Password, Phone)
Step 2: Craft details (Category, Years of experience, Brief bio, City/State)
Step 3: Account setup (Profile photo upload, Social links optional)


Google OAuth collapses to step 2 directly
Bottom: "Already have an account? [Sign in]" → /artisan/login

2.3 Admin Auth
[MODIFY] src/app/admin/login/page.tsx

Full dark page — Midnight Indigo background
Centered card in slightly lighter indigo (#2D3659)
"Tinted Admin" text only — no public branding
Fields: Email, Password
2FA code field appears after email/password verified
No Google OAuth — credentials only
No signup link — invite-only, no public link
Role check in middleware: if not admin role after login → redirect to /

[MODIFY] src/app/admin/signup/page.tsx

Same dark aesthetic as admin login
Invite code field at top (required, validated against invite_codes table)
Fields: Full Name, Email, Password, Confirm Password
2FA setup: QR code shown immediately after successful signup
Not linked from anywhere public — accessed only via invite link

2.4 Onboarding Pages
[MODIFY] src/app/onboarding/buyer/page.tsx

Light Vanilla Cream, warm and welcoming tone
Step 1: "What are you shopping for?" — interest tags (Home Decor, Jewelry, Clothing, etc.)
Step 2: Location (City, State) — for delivery estimates
Step 3: "How did you hear about us?" — attribution (optional)
Progress bar at top, skip option available
Completion → /

[MODIFY] src/app/onboarding/seller/page.tsx

Midnight Indigo sidebar showing progress steps, Vanilla Cream content area
Step 1: Store details (Store name, Store description, Profile photo)
Step 2: Category and specializations (multi-select)
Step 3: Bank details for payouts (account number, IFSC)
Step 4: KYC documents (PAN, Aadhaar)
Step 5: Review and submit
Cannot skip — all steps required before dashboard access

[MODIFY] src/app/onboarding/corporate/page.tsx

Already built — apply new design tokens only
Midnight Indigo + Vanilla Cream throughout


Phase 3 — Seller Landing Page
[NEW] src/app/artisan/page.tsx
Server component, no auth required.
Section 1 — Hero:

Full-bleed Midnight Indigo background
Large Playfair Display heading: "Turn Your Craft Into a Thriving Business"
DM Sans subheadline: "Join verified Indian artisans earning on Tinted"
Two CTAs: [Start Selling] (Terracotta Gold) + [Seller Login →] (outline cream)
Editorial artisan-at-work hero imagery
Scroll indicator arrow

Section 2 — Social Proof Strip:

Vanilla Cream background
4 stat numbers in JetBrains Mono: "500+ Artisans", "₹2Cr+ Paid Out", "1% Commission", "Weekly Payouts"
DM Sans labels below each number

Section 3 — How It Works:

3 steps with illustrated icons:

List your products (free, 5 minutes)
Receive orders from verified buyers
Get paid every Monday


Alternating layout desktop, stacked mobile

Section 4 — Why Tinted:

6 feature cards, 2×3 grid desktop / 1 col mobile:

1% platform commission
Weekly bank payouts
GST invoice generation
Verified buyer base
Dedicated seller dashboard
Custom order requests



Section 5 — Earnings Calculator:

Interactive client component
Slider: products sold per month (1–100)
Input: average price per product (₹)
Live output: "You'd earn approximately ₹X per month after commission"
Result displayed in Terracotta Gold

Section 6 — Artisan Testimonials:

3 cards, carousel on mobile
Artisan photo, name, craft type, city, quote, star rating

Section 7 — FAQ:

shadcn Accordion component
8 common seller questions: commission, payouts, KYC, returns, custom orders

Section 8 — Final CTA:

Midnight Indigo background
"Ready to start selling?" in Playfair Display
[Apply to Sell on Tinted] → /artisan/signup

[NEW] src/app/artisan/layout.tsx

Separate layout from main marketplace
Nav: Logo + "For Artisans" label + [Seller Login] button only
Footer: minimal — link to buyer marketplace, Terms, Privacy


Phase 4 — Public Marketplace
4.1 Global Layout
[MODIFY] src/app/(discovery)/layout.tsx
Navbar:

Mobile: Logo center, hamburger left, cart + search icons right
Desktop: Logo left, nav links center (Home, Categories, Corporate, Quiz), search + wishlist + cart + account right
Background: Vanilla Cream with subtle --border bottom
Active link: Terracotta Gold underline
Cart badge: Midnight Indigo pill with cream count
NO "Become a Seller" link anywhere in this navbar

Footer:

4 column grid desktop, stacked mobile
Column 1: Tinted logo + tagline + social links (Instagram, Pinterest, Twitter)
Column 2: Explore (Home, Categories, Corporate Gifts, Gift Quiz)
Column 3: Support (FAQ, Contact Us, Returns Policy, Track Order)
Column 4: Company (About Us, Blog, Careers, Press)
Bottom strip: "© 2025 Tinted" + Terms + Privacy + quiet "Sell on Tinted" text link (small, muted)

4.2 Homepage
[MODIFY] src/app/(discovery)/page.tsx
Hero Section:

Full-width Vanilla Cream background
Large Playfair Display headline: "Handcrafted with Love, Delivered to Your Door"
DM Sans subheadline
Prominent search bar (links to /search)
[Explore Collection] CTA in Terracotta Gold
Hero imagery: curated artisan product flat-lay, warm tones

Category Circles:

Horizontal scroll mobile, grid desktop
8 categories with circular product imagery
Home Decor, Jewelry, Clothing, Pottery, Art, Stationery, Bags, Gift Hampers

New Arrivals Grid:

Section heading in Playfair Display
Product cards: 2 col mobile, 3 col tablet, 4 col desktop
Card: warm cream bg, product image (square rounded), product name (DM Sans medium), seller name (muted link), price (JetBrains Mono), heart icon wishlist, "Add to Cart" on hover desktop / always visible mobile

Trending Collections Strip:

Horizontal scroll
Wide aspect ratio collection cards with Playfair Display overlay title

Gift Quiz CTA Banner:

Full-width Midnight Indigo background
"Not sure what to gift?" in Playfair Display
[Take the Gift Quiz →] in Terracotta Gold

Verified Artisans Spotlight:

4 seller cards: circular profile photo, store name, specialty, city
Links to /shop/[slug]

Corporate Gifting — Quiet Placement:

Small section below artisan spotlight, cream bg
"Planning corporate gifts?" + [Explore Corporate →]
Not a prominent banner — secondary placement only

4.3 Search Page
[MODIFY] src/app/(discovery)/search/page.tsx

Mobile: bottom drawer filter sheet, results stacked full width
Desktop: left sidebar filters (Midnight Indigo bg, cream text) + right results grid
Filter sections: Category, Price Range, Occasion, Rating, Verified Only, Bulk Ready
Results: canonical ProductCard component
Sort dropdown: Relevance, Price Low–High, Price High–Low, Newest, Top Rated
Active filters shown as removable chips below search bar
Empty state: "No results for '[query]'" + suggested categories

4.4 Categories Page
[MODIFY] src/app/(discovery)/categories/page.tsx

Hero: category name in large Playfair Display, full-width editorial image
Sub-category filter pills (horizontal scroll, Terracotta Gold active state)
Product grid below using canonical ProductCard
Breadcrumb nav at top in DM Sans small

4.5 Product Detail Page
[MODIFY] src/app/(discovery)/products/[id]/page.tsx
Mobile layout: image carousel → product info stacked below
Desktop layout: 60/40 split — image gallery left, product info right (sticky scroll)
Image Gallery:

Primary image large, thumbnail strip below
Pinch-to-zoom on mobile
Lightbox on desktop click

Product Info Panel:

Product name: Playfair Display H2
Seller name + verified badge → links to /shop/[slug]
Star rating + review count (tappable → scrolls to reviews section)
Price: JetBrains Mono, large
Variant selector (size, color, material) if applicable
Quantity selector
[Add to Cart] — Terracotta Gold, full width mobile
[Add to Wishlist] — outline button
[Request Custom Version] — ghost button
Pincode input → delivery estimate shown
Product description: DM Sans, collapsible on mobile
Occasion tags as chips

Tabs Section (below fold):

Details | Reviews | Shipping & Returns

Seller Mini-Card:

Profile photo, store name, rating, visit store link

4.6 Vendor Storefront
[MODIFY] src/app/shop/[slug]/page.tsx

Header: full-width banner image, circular seller avatar overlaid at bottom center
Seller name in Playfair Display H1
Craft type + city + member since in DM Sans muted
Rating + review count + total sales
Verified badge if applicable
Tabs: Products | About | Reviews | Catalog
Products tab: product grid using canonical ProductCard
About tab: seller story, craft process, materials
Reviews tab: vendor review list
Catalog tab: signed URL download (existing implementation, new styling)


Phase 5 — Shopping Flow
5.1 Cart
[MODIFY] src/app/cart/page.tsx

Mobile: full page, items stacked
Desktop: 65/35 split — items left, order summary right (sticky)

Cart Item Card:

Product image (small square, rounded corners)
Product name + variant in DM Sans
Seller name muted
Price in JetBrains Mono
Quantity stepper (− count +)
Remove button (trash icon)
"Save to Wishlist" ghost link

Order Summary Card:

Vanilla Cream card, Midnight Indigo header
Subtotal, Shipping, Tax, Total in JetBrains Mono
[Proceed to Checkout] — Terracotta Gold, full width
"Secure checkout" trust badge below

5.2 Checkout
[MODIFY] src/app/(discovery)/checkout/page.tsx

Single page, stepped layout — no multi-page navigation
Progress indicator at top: Address → Payment → Review
Step 1 — Delivery Address: saved addresses list + add new address form
Step 2 — Payment: Razorpay modal trigger
Step 3 — Review: full order summary + seller breakdown + [Place Order]
Mobile: accordion-style steps (only active step expanded)
Desktop: 65/35 — steps left, order summary right (sticky throughout)


Phase 6 — Buyer Portal
6.1 Buyer Layout
[NEW] src/app/(buyer)/layout.tsx

Mobile: bottom tab bar (Home, Orders, Wishlist, Messages, Account)
Desktop: left sidebar with same links
Sidebar/tabs: Midnight Indigo bg, cream text, Terracotta Gold active indicator
Notification dot on Messages and Orders tabs when unread/pending

6.2 Orders
[MODIFY] src/app/orders/page.tsx

Filter tabs: All | Active | Delivered | Cancelled
Order card per entry:

Product thumbnail grid (up to 3 images shown)
Order ID in JetBrains Mono (muted)
Status badge (color-coded using StatusBadge component)
Total in JetBrains Mono
Date in DM Sans small
"View Details" link →



[MODIFY] src/app/orders/[id]/page.tsx

Timeline-style status tracker at top:

5 steps: Confirmed → Processing → Shipped → Out for Delivery → Delivered
Active step highlighted in Terracotta Gold
Completed steps in Success green


Order items list below timeline
Seller info card (name, rating, link to store)
Delivery address card
Payment summary card in JetBrains Mono
Action buttons contextual to status:

Cancel (if within cancellation window)
Return (if delivered)
Leave a Review (if delivered, not yet reviewed)
Download GST Invoice (corporate buyers only)



6.3 Wishlists
[MODIFY] src/app/wishlist/page.tsx

Wishlist cards grid: name, item count, visibility badge (Public/Private)
[+ Create Wishlist] button in Terracotta Gold
Tap/click → opens wishlist detail with product grid
Share link button on public wishlists

6.4 Gift Lists
[MODIFY] src/app/giftlist/[token]/page.tsx

Public-facing, no auth required to view
Vanilla Cream, Playfair Display heading: "Gifting for [Name]"
Product grid with "Buy as Gift" button on each item
Share button (copy link to clipboard)
OG meta tags for social sharing (existing implementation, new styling)

6.5 Custom Requests
[MODIFY] src/app/custom-requests/page.tsx

List of submitted requests with status badges
Request card: type icon, title, status, submitted date, response count
[+ New Request] button → 5-step wizard
Wizard redesigned with new tokens:

Midnight Indigo step indicator sidebar (desktop)
Cream content area
Terracotta Gold active step + next button



6.6 Inbox (Chat)
[MODIFY] src/app/chats/page.tsx

Mobile: conversation list full screen → tap → conversation full screen (back button)
Desktop: two-panel layout — list left (320px fixed), conversation right (fills remaining)
Conversation list: avatar, name, last message snippet, timestamp, unread count badge (Terracotta Gold)
Chat bubbles: buyer messages right (Terracotta Gold bg, cream text), seller messages left (Midnight Indigo bg, cream text)
Input bar fixed at bottom, send button Terracotta Gold
File/image attachment button inline

6.7 Notifications
[MODIFY] src/app/notifications/page.tsx

Grouped by recency: Today | Yesterday | This Week | Older
Notification row: type icon (order/review/chat/system), message text, timestamp, unread dot (Terracotta Gold)
"Mark all as read" button top right
Tap notification → navigates to relevant page
Empty state: "You're all caught up!" with simple illustration


Phase 7 — Seller Portal
7.1 Seller Layout
[MODIFY] src/app/dashboard/layout.tsx

Desktop: fixed left sidebar 240px, full Midnight Indigo
Mobile: bottom tab bar (5 primary links) + hamburger for remaining items
Sidebar items with icons:

Overview (dashboard icon)
Analytics (chart icon)
Products (grid icon)
Orders (box icon)
Catalog (book icon)
Inbox (chat icon)
Payouts (wallet icon)
KYC (shield icon)
Settings (gear icon)


Bottom of sidebar: seller avatar + store name + "View Store →" link
Active item: Terracotta Gold left border + slightly lighter indigo background
All sidebar text in Vanilla Cream

7.2 Seller Dashboard
[MODIFY] src/app/dashboard/page.tsx

Greeting: "Good morning, [Store Name]" in Playfair Display
4 metric cards on cream background:

Revenue this month (JetBrains Mono + growth % arrow)
Orders pending action (amber if >0)
Active product listings
Store rating with star icon


Recent orders table (last 5, compact)
Quick actions row: [+ Add Product] [View Analytics] [Manage Orders]
Performance insight card at bottom (rule-based insight from D19, labelled "This Week's Insight")

7.3 Analytics
Already being built per D19 plan — apply new design tokens:

Chart primary series: Terracotta Gold
Chart secondary series: Midnight Indigo light (#2D3659)
Card backgrounds: Vanilla Cream
Section headers: Playfair Display H3
Period selector tabs: Midnight Indigo active, cream text

7.4 Products
[MODIFY] src/app/dashboard/products/page.tsx

Top bar: search input left + [+ Add Product] button right (Terracotta Gold)
Filter tabs: All | Active | Draft | Archived
Desktop: data table (Image, Name, Category, Price, Stock, Status, Actions)
Mobile: card view (image + name + status badge + actions row)
Status badges: active (green), draft (amber), archived (grey)
Inline actions per row: Edit | Archive | Toggle Active

[MODIFY] src/app/dashboard/products/new/page.tsx

Product form with new design tokens
Section headings in Playfair Display H3
Upload zones: dashed cream border, Terracotta Gold hover state
Variant rows: clean table-style layout
Corporate gifting toggle section at bottom

7.5 Seller Orders
[MODIFY] src/app/dashboard/orders/page.tsx

Filter tabs: All | New | Processing | Shipped | Delivered | Cancelled
Mobile: order cards
Desktop: order table with sortable columns
Status update dropdown inline on each order row
Orders pending >24h highlighted with amber left border
"Corporate Order" badge on orders from corporate buyers

7.6 Payouts Dashboard
[MODIFY] src/app/dashboard/payouts/page.tsx

Balance summary strip (4 cards):

Total Earned (all time)
Total Paid Out
Pending Next Payout
On Hold (disputed)


"Next payout: Monday [date]" info banner in Terracotta Gold
Payout history table: Period, Amount (JetBrains Mono), Status badge, Bank (masked), Paid date
Click row → expands to show included order IDs
Ledger view (collapsible): full transaction log, filterable by date
KYC incomplete banner if not yet approved

7.7 KYC
[MODIFY] src/app/dashboard/kyc/page.tsx

Step progress indicator: Midnight Indigo bg, Terracotta Gold active step
Document upload zones with drag-and-drop support
Status per document: Pending (grey) | Under Review (amber) | Approved (green) | Rejected (red)
Rejection reason shown inline below document if rejected
Resubmit button appears on rejected documents


Phase 8 — Corporate Portal
[MODIFY] src/app/corporate/page.tsx
Apply new design tokens to existing D17 implementation:

Hero: Midnight Indigo background (replace current dark green)
Category circles section: Vanilla Cream background
Filter sidebar: Midnight Indigo bg, cream text
Product cards: Vanilla Cream
CTAs: Terracotta Gold

[MODIFY] src/app/corporate/dashboard/page.tsx
Corporate buyer dashboard:

Order history filtered to corporate orders
"Download GST Invoice" prominent per order
Usage stats: Total Spend (JetBrains Mono), Total Orders, Avg Order Value
"Request Custom Corporate Order" CTA in Terracotta Gold


Phase 9 — Admin Portal
9.1 Admin Layout
[MODIFY] src/app/admin/layout.tsx

Full dark theme via data-theme="admin"
Left sidebar: darkest indigo (#1A2035)
Sidebar items:

Dashboard
Users
Team
KYC Review
Reviews
Payouts
Invite Codes
Audit Logs


No decorative elements — purely functional
"Tinted Admin" text label, small and understated

9.2 Admin Dashboard
[MODIFY] src/app/admin/page.tsx

Platform metrics strip: Total GMV, Total Users, Active Sellers, Pending KYC count
Recent activity feed (last 10 audit log entries)
Quick action buttons: Review Pending KYC | Process Payouts | View Flagged Reviews

9.3 All Admin Pages
Apply dark admin theme consistently:
src/app/admin/users/page.tsx

Searchable user table
Columns: Name, Email, Role badge, Status, Joined, Actions
Inline actions: View | Suspend | Activate | Change Role

src/app/admin/team/page.tsx

Admin team member list
Invite new admin via invite code generation

src/app/admin/kyc/page.tsx

KYC review queue, sorted by submission date
Click → side panel opens with document viewer left + approve/reject form right
Rejection requires reason text (shown to seller)

src/app/admin/reviews/page.tsx

Flagged reviews queue
Review text + flag reason shown
Actions: Approve | Remove | Dismiss Flag

src/app/admin/payouts/page.tsx

Payout management table
Filter by status: Pending | Processing | Paid | Failed | On Hold
Manual trigger option for failed payouts

src/app/admin/invite-codes/page.tsx

Generate new invite codes (for admin signup)
Table: Code, Created By, Used By (if used), Expires At, Status

src/app/admin/audit-logs/page.tsx

Full audit log table
Filterable by: user, action type, date range
Exportable as CSV
Columns: Timestamp, User, Action, Entity, IP Address, Details


Phase 10 — Shared Components
[NEW] src/presentation/components/shared/ProductCard.tsx
Single canonical product card used everywhere:

Props: product, showWishlistButton, showSellerName, size (sm/md/lg)
Warm cream card, 12px border radius
Desktop hover: shadow lift + "Add to Cart" button reveals
Mobile: "Add to Cart" always visible as icon button
Wishlist heart icon top right of image
Price in JetBrains Mono
Seller name links to /shop/[slug]

[NEW] src/presentation/components/shared/StatusBadge.tsx
Consistent status badges across all portals:

Maps any status string → color + label
Covers: order status, KYC status, product status, payout status, review status
Sizes: sm (table rows) | md (cards) | lg (detail pages)

[NEW] src/presentation/components/shared/EmptyState.tsx
Reusable empty state component:

Props: illustration, title, description, action (optional CTA)
Centered layout, Vanilla Cream background
Simple line-art SVG illustrations per context

[NEW] src/presentation/components/shared/PageHeader.tsx
Consistent page header for all portal pages:

Title in Playfair Display H1
Optional breadcrumb above in DM Sans small
Optional subtitle in DM Sans muted
Optional action button right-aligned (Terracotta Gold)

[NEW] src/presentation/components/shared/MobileBottomNav.tsx
Bottom navigation bar for mobile buyer experience:

5 tabs: Home, Search, Wishlist, Orders, Account
Active tab: Terracotta Gold icon + label
Inactive tab: muted indigo
Notification badge (Terracotta Gold dot) on Orders and Account when relevant

[NEW] src/presentation/components/shared/SectionHeader.tsx
Reusable section heading for homepage and landing pages:

Large label (optional, small caps DM Sans, Terracotta Gold)
Title in Playfair Display
Subtitle in DM Sans muted
Optional "View all →" link right-aligned


Implementation Order
PhaseScopePriorityPhase 0Design system, CSS tokens, typographyFirst — everything else depends on thisPhase 1Middleware updates for new URL structureSecond — auth routing must work before pagesPhase 2All auth pages (buyer, seller, admin)ThirdPhase 3Seller landing page /artisanFourthPhase 10Shared components (build as needed)Parallel with phases 4–9Phase 4Public marketplace pagesFifthPhase 5Shopping flow (cart + checkout)SixthPhase 6Buyer portalSeventhPhase 7Seller portalEighthPhase 8Corporate portalNinthPhase 9Admin portalTenth

Verification Plan
Per Phase

npx tsc --noEmit after each phase — zero errors
npm run test — all 94+ existing tests still pass (no backend logic changes)
Visual review on Chrome mobile emulator at 375px and desktop at 1440px
Check all auth redirects work correctly after middleware update

Auth Flow Testing

Buyer hits /dashboard → redirected to /
Buyer hits /artisan/login → allowed (they can view seller login)
Seller hits /login → redirected to /artisan/login
Seller hits /admin → redirected to /
Admin hits /login → redirected to /admin/login
Unauthenticated user hits /orders → redirected to /login?redirect=/orders
Corporate buyer hits /corporate/dashboard → allowed

Design QA

All text passes WCAG AA contrast ratio (4.5:1 minimum) against respective backgrounds
Playfair Display + DM Sans load without flash of unstyled text (FOUT) — verify display: swap working
All interactive elements have visible focus states (Terracotta Gold ring)
Bottom nav visible and functional on 375px mobile
No horizontal scroll on any page at 375px viewport
Seller portal sidebar collapses correctly to bottom tabs on mobile