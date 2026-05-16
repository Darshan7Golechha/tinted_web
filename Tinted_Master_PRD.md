
TINTED
Marketplace Platform
Master Product Requirements Document
Version 1.0  |  2025
Confidential — Internal Use Only
Domains
Status
Stack
Architecture
30 Core Domains
Web Launch v1
Next.js + Supabase
DDD + AI-first

0. How to Read This Document
This document is the single source of truth for the Tinted marketplace web platform. It covers every feature, every database table, every API contract, every user-facing screen, and every AI rule — from the simplest use case to the most complex edge case.

0.1 Who This Is For
	•	Developers: Every schema, API shape, and DDD folder location is here. You should never need to guess.
	•	Designers: Every screen, every state (empty, loading, error, success), and every user flow is documented.
	•	Product / Business: Every business rule, every decision, and every TBD item is marked clearly.
	•	AI Assistants: A dedicated section at the end defines exactly what AI can and cannot do in each domain.

0.2 Symbols Used
Symbol
Meaning
✅
Confirmed decision — do not change without product review
⏳ TBD
Decision pending — do not build this until confirmed
⚠️ Note
Important implementation detail or gotcha
ℹ️ Info
Background context, not a rule
🔐
Security-sensitive — requires extra care
🤖
AI-assisted feature — see AI Rules section

0.3 Architecture at a Glance
Tinted follows Domain-Driven Design (DDD). Every feature belongs to a domain. Every domain has the same structure:
src/
  domain/           ← Pure business logic. No framework, no database.
    [domain]/
      entities/     ← TypeScript types (e.g. User, Order, Product)
      value-objects/← Immutable types that have no identity (e.g. Money, Address)
      repositories/ ← Interfaces only — what operations are possible
      services/     ← Business rules that span multiple entities
      events/       ← Domain events (e.g. OrderPlaced, PaymentFailed)
  infrastructure/   ← Supabase queries, Razorpay calls, email, storage
    [domain]/
      supabase/     ← Actual DB queries implementing repository interfaces
      external/     ← Third-party API calls
  application/      ← Use cases. Orchestrates domain + infrastructure
    [domain]/
      use-cases/    ← One file per use case (e.g. PlaceOrder, CancelOrder)
  presentation/     ← Next.js App Router: pages, layouts, components
    [domain]/
      page.tsx
      components/
  shared/           ← Cross-cutting: auth context, error types, utils

0.4 Tech Stack Summary
Layer
Technology
Why
Framework
Next.js 15 (App Router)
SSR for SEO — product pages, seller profiles must be indexable by Google
Language
TypeScript
Type safety across the full stack. DDD requires strong types.
Database
Supabase (PostgreSQL)
Auth, DB, Storage, Realtime — one platform. Row-level security built in.
Auth
Supabase Auth
Email + Google OAuth. JWT compatible with mobile app.
Storage
Supabase Storage
Product images, catalog PDFs, profile photos.
Realtime
Supabase Realtime
Chat messages, order status updates, notifications.
Styling
Tailwind CSS + shadcn/ui
Consistent design system. Production-grade components.
Payments
Razorpay Web SDK
UPI, Cards. India-first payment gateway.
Email
Resend
Transactional emails. Order confirmation, OTPs, notifications.
AI
Claude API (Anthropic)
Gift quiz, smart search, custom order assist, admin moderation.
Deployment
Vercel
Native Next.js. Edge functions. Zero config.
Background Jobs
Supabase Edge Functions
Payout processing, payment webhooks, reminder triggers.

1. Domain: Users & Authentication
This domain controls who can access Tinted, how they prove their identity, and what they are allowed to do. Everything else in the platform depends on this domain being correct.

1.1 User Roles
Tinted has four distinct user roles. Each role has a different onboarding flow, different permissions, and sees a different version of the platform.
Role
Who They Are
What They Can Do
How They Sign Up
Buyer
A person who wants to purchase gifts or artisan products
Browse, search, wishlist, cart, checkout, order, review, chat with sellers
Dedicated buyer signup page
Seller / Vendor
An artisan, maker, or small business who creates and sells handmade/custom products
Create listings, manage orders, chat with buyers, receive payouts, access analytics dashboard
Dedicated seller signup page
Corporate Buyer
A company or professional placing bulk or branded gift orders
Everything a buyer can do, plus bulk order enquiries, branded order requests, GST invoicing
Dedicated corporate signup page
Admin
Internal Tinted operator
Verify sellers, manage disputes, configure platform, view all data, create other admins
Invite-only, created by superadmin only

1.2 Authentication Methods
1.2.1 Email + Password
	•	User enters email and password
	•	Supabase sends a 6-digit OTP to the email address
	•	User enters OTP — account is verified
	•	User is redirected to their role-specific onboarding flow

1.2.2 Google OAuth
	•	User clicks "Continue with Google"
	•	Google OAuth popup opens
	•	User grants permission
	•	Supabase creates account using Google email — no OTP needed
	•	User is redirected to role-specific onboarding flow

ℹ️ Info: Google OAuth skips email verification because Google has already verified the email. No OTP step is shown.

1.3 Buyer Signup Flow
	•	User lands on /signup/buyer
	•	Fills: Full Name, Email, Password (min 8 chars, 1 number, 1 special char)
	•	Clicks "Create Account"
	•	Verification email sent — user sees "Check your inbox" screen
	•	User clicks link in email — account activated
	•	Redirected to buyer onboarding (Domain 2)

1.4 Seller Signup Flow
	•	User lands on /signup/seller
	•	Fills: Full Name, Email, Password, Store Name, City, State
	•	Selects specialization tags from fixed list (multi-select)
	•	Clicks "Create Seller Account"
	•	Verification email sent
	•	User verifies email
	•	Redirected to seller onboarding (Domain 3)

1.5 Corporate Buyer Signup Flow
	•	User lands on /signup/corporate
	•	Fills: Contact Person Name, Work Email, Company Name, Password
	•	Optionally: GST Number (not mandatory at signup)
	•	Clicks "Create Corporate Account"
	•	Verification email sent to work email
	•	User verifies and lands on corporate onboarding (Domain 4)

1.6 Admin Account Creation
	•	Only a Superadmin can create admin accounts
	•	Superadmin goes to Admin Panel > Team > Invite Admin
	•	Enters the new admin's email
	•	System sends an invite link (valid for 48 hours)
	•	Admin clicks link, sets password, and is immediately active
	•	Admin accounts require 2FA (TOTP app) — mandatory
⚠️ Note: There is no public admin signup page. Any attempt to access /signup/admin redirects to the home page. The first superadmin account is created directly in the Supabase dashboard during initial setup.

1.7 Login Flow
	•	User goes to /login
	•	Enters email + password OR clicks "Continue with Google"
	•	On success: Supabase returns JWT session
	•	System checks user role from profiles table
	•	Redirects based on role:
	•	Buyer → /home (buyer feed)
	•	Seller → /dashboard (analytics dashboard)
	•	Corporate Buyer → /home (buyer feed with corporate features unlocked)
	•	Admin → /admin

1.8 Database Schema — Auth Domain
Table: profiles
One row per user. Created automatically when Supabase Auth creates a new user. This is the central user record.
Column
Type
Nullable
Description
id
uuid (PK)
No
Matches auth.users.id from Supabase Auth
email
text
No
User email address
full_name
text
No
Display name
avatar_url
text
Yes
Profile photo URL in Supabase Storage
role
text
No
One of: buyer, seller, corporate, admin
phone
text
Yes
Optional phone number
is_active
boolean
No
Default true. False = suspended by admin
onboarding_complete
boolean
No
Default false. True when onboarding done
created_at
timestamptz
No
Auto-set by Supabase
updated_at
timestamptz
No
Auto-updated on any change

Table: seller_profiles
Extended data for sellers only. One-to-one with profiles where role = seller.
Column
Type
Nullable
Description
id
uuid (PK, FK → profiles.id)
No
Same ID as the base profile
store_name
text
No
Public store name shown on storefront
bio
text
Yes
Short description / seller story
cover_photo_url
text
Yes
Banner image for storefront
city
text
No
City where seller is based
state
text
No
State where seller is based
specialization_tags
text[]
No
Array of tags from fixed list
is_verified
boolean
No
True = paid verification badge active
verification_expires_at
timestamptz
Yes
When the recurring verification expires
kyc_status
text
No
One of: pending, submitted, approved, rejected
pan_number
text
Yes
PAN card number — encrypted at rest
bank_account_number
text
Yes
Encrypted at rest
bank_ifsc
text
Yes
Bank IFSC code
bank_account_name
text
Yes
Name as per bank account
gst_number
text
Yes
GST number if seller is registered
catalog_pdf_url
text
Yes
URL of uploaded catalog PDF in Storage
response_rate
numeric
Yes
Computed: % messages responded to within 24h
avg_response_hours
numeric
Yes
Computed: avg hours to first response
fulfilment_rate
numeric
Yes
Computed: % orders fulfilled on time
total_sales
integer
No
Running count of completed orders
follower_count
integer
No
Deprecated — follow feature removed
is_bulk_ready
boolean
No
Seller opts into accepting bulk orders
created_at
timestamptz
No
Auto-set

Table: corporate_profiles
Extended data for corporate buyers only.
Column
Type
Nullable
Description
id
uuid (PK, FK → profiles.id)
No
Same ID as base profile
company_name
text
No
Legal company name
gst_number
text
Yes
GST number for invoice purposes
billing_address
jsonb
Yes
Full billing address object
contact_person
text
No
Name of the primary contact at the company
onboarding_complete
boolean
No
Default false
created_at
timestamptz
No
Auto-set

Table: admin_profiles
Column
Type
Nullable
Description
id
uuid (PK, FK → profiles.id)
No
Same ID as base profile
is_superadmin
boolean
No
Only superadmins can create/delete other admins
two_fa_enabled
boolean
No
Must be true — enforced before any admin action
invited_by
uuid (FK → profiles.id)
Yes
Which admin invited this one
last_login_at
timestamptz
Yes
Last successful login
created_at
timestamptz
No
Auto-set

1.9 Row-Level Security (RLS) Policies
Supabase RLS ensures users can only access data they are allowed to see. These policies are enforced at the database level — not just the application level.
Table
Policy
Rule
profiles
Users read own profile
auth.uid() = id
profiles
Users update own profile
auth.uid() = id
profiles
Admins read all profiles
role = admin in requesting user's profile
seller_profiles
Anyone reads public seller info
SELECT always allowed (store_name, bio, city, etc.)
seller_profiles
Seller writes own profile
auth.uid() = id
corporate_profiles
Corporate reads own profile
auth.uid() = id
admin_profiles
Superadmin reads all
is_superadmin = true

1.10 API Contracts
POST /api/auth/signup
Handled by Supabase Auth SDK directly from the frontend. No custom route needed.
// Buyer signup — called from /signup/buyer
const { data, error } = await supabase.auth.signUp({
  email: 'buyer@example.com',
  password: 'SecurePass1!',
  options: {
    data: { full_name: 'Priya Sharma', role: 'buyer' }
  }
});
 
// On success, Supabase sends verification email automatically.
// A database trigger creates a row in public.profiles using the metadata.

POST /api/auth/login
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'priya@example.com',
  password: 'SecurePass1!'
});
 
// data.session.access_token = JWT for all subsequent requests
// data.user.user_metadata.role = 'buyer' | 'seller' | 'corporate' | 'admin'

POST /api/auth/google
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: 'https://tinted.in/auth/callback'
  }
});
// User is redirected to Google, then back to /auth/callback
// /auth/callback exchanges the code for a session and redirects by role

1.11 DDD Folder Structure
src/
  domain/auth/
    entities/
      User.ts           ← User type with role, id, email, onboarding_complete
      Session.ts        ← JWT session wrapper
    value-objects/
      Email.ts          ← Validates email format
      Password.ts       ← Validates password strength rules
    repositories/
      IUserRepository.ts ← Interface: findById, findByEmail, updateRole
    services/
      AuthService.ts    ← Validates role assignment, checks if email exists
  infrastructure/auth/
    supabase/
      UserRepository.ts ← Implements IUserRepository using Supabase client
  application/auth/
    use-cases/
      SignUpBuyer.ts
      SignUpSeller.ts
      SignUpCorporate.ts
      Login.ts
      GoogleOAuth.ts
      CreateAdminInvite.ts
  presentation/auth/
    (signup)/
      buyer/page.tsx
      seller/page.tsx
      corporate/page.tsx
    (login)/
      page.tsx
    callback/
      page.tsx          ← Handles OAuth redirect

1.12 Edge Cases & Error Messages
Scenario
What Happens
User-Facing Message
Email already registered
Signup blocked
"An account with this email already exists. Try logging in instead."
Wrong password
Login fails
"Incorrect email or password. Please try again."
Unverified email tries to login
Login blocked
"Please verify your email first. Check your inbox for a verification link."
Verification link expired
Resend option shown
"This link has expired. Click below to get a new one."
Google account with existing email
Accounts linked automatically by Supabase
Seamless login — no error
Suspended account login
Login blocked
"Your account has been suspended. Contact support@tinted.in"
Admin login without 2FA setup
2FA setup forced before dashboard access
"Please set up two-factor authentication to continue."

2. Domain: Buyer Onboarding
After a buyer verifies their email, they land on a single onboarding screen. The goal is to get them to the marketplace feed as fast as possible. Onboarding is minimal by design.

2.1 Onboarding Screen
Shown once, immediately after email verification. Buyers cannot skip this screen but it takes under 30 seconds.
Fields
	•	Display Name (required): Pre-filled with their full name from signup. They can change it. This is the name shown on reviews and wishlists.
	•	Profile Photo (optional): Upload from device. Max 5MB. JPEG or PNG. Uploaded to Supabase Storage bucket: avatars/buyers/.

Flow
	•	Name field is pre-filled — most buyers just tap Continue
	•	Photo is optional — skip is implicit (just tap Continue without uploading)
	•	Tapping Continue saves to profiles table and sets onboarding_complete = true
	•	Buyer is redirected to /home (the buyer feed)

ℹ️ Info: There is no skip button. The name is always pre-filled from signup, so the screen is never truly blank. This removes the cognitive load of "do I need to fill this?"

2.2 Editing Profile Later
Buyers can update their name and photo at any time from /account/profile. The same validation applies. Changes take effect immediately.

2.3 Schema
No new table. All data lives in the profiles table (Domain 1). The onboarding_complete flag in profiles.onboarding_complete is set to true on completion.

2.4 DDD Structure
src/
  application/buyer-onboarding/
    use-cases/
      CompleteOnboarding.ts   ← Updates profiles, sets onboarding_complete = true
      UpdateBuyerProfile.ts   ← Same logic, used from settings page
  presentation/onboarding/
    buyer/
      page.tsx                ← Single-screen onboarding form

3. Domain: Seller Onboarding & KYC
Sellers go through a more detailed onboarding than buyers. Their store is their public identity on Tinted — it needs enough information to be credible to buyers from day one.

3.1 Onboarding Steps
Seller onboarding is a 3-step wizard. Each step is one screen. Sellers can exit and return — progress is saved automatically.
Step 1 — Store Identity
	•	Store Name: Pre-filled from signup. Editable. Max 60 characters. Shown publicly.
	•	City & State: Pre-filled from signup. Editable. Shown on seller profile as "Based in [City], [State]".
	•	Bio / Store Story: Free text. Max 500 characters. Tells buyers who the seller is.
	•	Cover Photo: Upload. Max 10MB. JPEG or PNG. Banner image for the storefront.
	•	Profile Photo: Upload. Max 5MB. Avatar shown next to store name everywhere.

Step 2 — Specializations
Seller picks from a fixed list of tags. Multiple tags allowed. These appear on their profile and are used for search/filtering.
Full tag list:
Category
Category
Category
Wedding & Bridal
Corporate Gifting
Birthday Gifts
Anniversary Gifts
Festive / Diwali
Festive / Rakhi
Festive / Christmas
Eco-Friendly
Handmade Jewelry
Home Décor
Wall Art
Custom Portraits
Personalized Gifts
Baby & Newborn
Kids & Toys
Candles & Fragrance
Ceramics & Pottery
Textiles & Fabric
Leather Goods
Paper & Stationery
Digital Products
Hampers & Gift Boxes
Bulk Ready
Quick Turnaround (48h)
Luxury / Premium
Under ₹500
Pan-India Delivery

Step 3 — KYC (Optional at Onboarding)
Sellers can skip KYC during onboarding. However:
	•	Without KYC: Seller CANNOT publish any posts. Posts section is locked with a "Complete KYC to start selling" message.
	•	With KYC: Seller can publish posts immediately.
	•	KYC required fields: PAN card number + Bank account number + IFSC code + Account holder name.
	•	GST number: Optional. Seller declares it if they have one. Not required.
⚠️ Note: KYC data (PAN, bank account) is encrypted at rest using Supabase's column-level encryption. Never stored in plain text.

3.2 Verification Badge
The Tinted Verified badge is separate from KYC. It is a premium, recurring paid feature.
What Verification Does
	•	Custom Request Pool Access: Verified sellers can see AND respond to buyer custom order requests from the global pool. Non-verified sellers can see requests but the Respond button is locked.
	•	Verified Badge: A checkmark badge appears on their storefront, product listings, and chat.
	•	Priority in Search: Verified sellers rank higher in search results (all else equal).

Verification Pricing
⏳ TBD: Exact pricing for verification badge subscription not yet decided. Will be monthly and annual options. Build the infrastructure to support both billing cycles. Use Razorpay Subscriptions.

Verification Flow
	•	Seller goes to Dashboard > Verification
	•	Sees benefits and pricing
	•	Chooses monthly or annual plan
	•	Pays via Razorpay
	•	Badge activates immediately
	•	Recurring charge on same date each month/year
	•	If payment fails, badge deactivated after 3-day grace period

3.3 Specialization Tags — Database Storage
Tags are stored as a PostgreSQL text array in seller_profiles.specialization_tags. Example: {"Wedding & Bridal", "Personalized Gifts", "Bulk Ready"}

3.4 DDD Structure
src/
  domain/seller-onboarding/
    entities/
      SellerProfile.ts
    value-objects/
      PANNumber.ts        ← Validates PAN format (AAAAA9999A)
      IFSCCode.ts         ← Validates IFSC format
    services/
      KYCValidationService.ts
  application/seller-onboarding/
    use-cases/
      CompleteSellerOnboarding.ts
      SubmitKYC.ts
      ActivateVerificationBadge.ts
      RenewVerification.ts
  presentation/onboarding/seller/
    page.tsx              ← 3-step wizard

4. Domain: Corporate Buyer Onboarding
Corporate buyers are companies or professionals placing bulk or branded gift orders. Their onboarding is minimal — just an email confirmation screen with one additional field.

4.1 Onboarding Screen
After email verification, corporate buyers see a single screen with:
	•	Company Name: Pre-filled from signup. Editable.
	•	GST Number: Optional. If provided, appears on all invoices.
	•	Billing Address: Optional at onboarding. Can be added later. Required at checkout.

ℹ️ Info: Corporate buyers pay upfront at checkout, the same as regular buyers. Net-30 invoice billing is a future scope item.

4.2 Corporate Account Sharing
One corporate account = one email login. The account holder can share their login credentials internally within their company. Tinted does not enforce single-device usage for corporate accounts. Multi-user corporate accounts (team seats) are future scope.

4.3 What Corporate Buyers Unlock
Feature
Available to Corporate Buyer?
Browse & buy like a regular buyer
Yes
Corporate Gifting browse section
Yes — unlocked automatically by role
Bulk order enquiry form
Yes
GST invoice download
Yes
Branded/custom order requests
Yes
Multiple saved addresses
Yes (same 3-4 limit as buyers)
Net-30 / invoice billing
No — TBD for future

4.4 DDD Structure
src/
  application/corporate-onboarding/
    use-cases/
      CompleteCorporateOnboarding.ts
      UpdateCorporateProfile.ts
  presentation/onboarding/corporate/
    page.tsx

5. Domain: Seller Profile & Storefront
Every seller has a public-facing storefront page. This is their brand on Tinted — what buyers see when they click on a seller's name anywhere on the platform. It must communicate trust, quality, and identity instantly.

5.1 Storefront Layout
URL structure: /shop/[store-slug] where store-slug is a URL-safe version of the store name (e.g. /shop/handcraft-studio)

Header Section (Always Visible)
	•	Cover Photo: Full-width banner. 1200×400px recommended. If not set, a default branded gradient is shown.
	•	Store Avatar: Circular photo overlaid at bottom-left of cover.
	•	Store Name: Large text. Verified badge shows here if active.
	•	Tagline / Bio: First 120 characters of bio. "Read more" expands the full bio.
	•	Location: Based in [City], [State]
	•	Seller Stats Row: Total Products · Avg Rating · Total Reviews · Member Since [Year]
	•	Action Buttons: "Message" opens chat. "Request Custom Order" opens custom order request form.

Tab Navigation
Tab
Content
Products
Grid of all the seller's active product listings. Paginated. Filterable by category.
Catalog
Download the seller's PDF catalog (authenticated users only). If no catalog uploaded, this tab is hidden.
Reviews
All vendor reviews with star breakdown. Paginated.
About
Full bio, specialization tags, city/state, GST registered label (if applicable), member since date, response rate, fulfilment rate.

5.2 Credibility Signals
These appear on the About tab and in a compact form on the header:
	•	Verified Badge: Green checkmark. Text: "Tinted Verified Seller". Only if is_verified = true and verification not expired.
	•	Response Rate: e.g. "Responds to 94% of messages". Computed from chat data.
	•	Avg Response Time: e.g. "Typically replies within 3 hours". Computed from chat data.
	•	Fulfilment Rate: e.g. "98% orders fulfilled on time". Computed from orders data.
	•	Bulk Ready Badge: Shown if is_bulk_ready = true. Text: "Accepts Bulk Orders".
	•	KYC Verified: Small shield icon. Text: "Identity Verified". Shown if kyc_status = approved.

5.3 Catalog PDF Feature
Seller Uploads Catalog
	•	Seller goes to Dashboard > My Catalog > Upload PDF
	•	Selects a PDF file. Max 20MB.
	•	Tinted's Supabase Edge Function watermarks the PDF with: "Downloaded from Tinted.in — [StoreName]"
	•	Watermarked PDF is stored in Supabase Storage bucket: catalogs/[seller_id]/
	•	"Download Catalog" button appears on the seller's Catalog tab

Buyer Downloads Catalog
	•	Buyer must be logged in (any role)
	•	Guest users see: "Sign in to download this catalog"
	•	Logged-in users click "Download Catalog"
	•	A signed Supabase Storage URL is generated (valid for 60 minutes)
	•	File downloads with the watermarked version

5.4 Seller Verification Badge — Recurring Payment
States
State
What the Seller Sees
Not verified
"Get Verified" CTA on dashboard. Respond button locked on custom request pool.
Verified (active)
Badge displayed. Custom requests accessible. Expiry date shown on dashboard.
Verified (expiring in 7 days)
Yellow warning banner on dashboard: "Your verification renews on [date]"
Verification expired
Badge removed. Custom request access locked again. "Renew" CTA shown.
Payment failed
3-day grace period. Daily email reminders. After 3 days: badge deactivated.

5.5 Schema Additions
All fields already covered in seller_profiles table in Domain 1. Key fields referenced here:
	•	store_slug: Add this column to seller_profiles. URL-safe store name. Unique. Auto-generated from store_name on creation. Seller can change once.
-- Add to seller_profiles
ALTER TABLE seller_profiles
  ADD COLUMN store_slug text UNIQUE,
  ADD COLUMN catalog_pdf_url text,
  ADD COLUMN catalog_watermarked_url text;
 
-- Index for fast storefront lookup
CREATE UNIQUE INDEX idx_seller_store_slug ON seller_profiles(store_slug);

5.6 DDD Structure
src/
  domain/seller-profile/
    entities/
      SellerStorefront.ts    ← Public-facing seller data aggregate
    services/
      StorefrontService.ts   ← Computes response_rate, fulfilment_rate
      VerificationService.ts ← Checks badge validity, handles expiry
  application/seller-profile/
    use-cases/
      GetStorefront.ts
      UploadCatalogPDF.ts
      ActivateVerification.ts
      CheckVerificationExpiry.ts  ← Run daily via Edge Function
  presentation/(public)/shop/[slug]/
    page.tsx                 ← SSR for SEO
    components/
      StorefrontHeader.tsx
      ProductsTab.tsx
      CatalogTab.tsx
      ReviewsTab.tsx
      AboutTab.tsx

6. Domain: Products & Listings
Products (called "posts" internally from the mobile app, called "listings" or "products" in the UI) are the core inventory of Tinted. A seller creates a product listing, buyers discover it, and transactions happen.

6.1 Product Types
Type
Description
direct
A ready-made product the buyer can purchase immediately. Standard e-commerce flow.
custom
A personalised or made-to-order product. Seller makes it after the order is placed. May involve buyer providing personalisation details.
made_to_order
Special status — product exists but is made fresh for each buyer. No stock count. Buyer submits a request.
digital
Future scope. A digital product (design file, printable, etc.)

⚠️ Note: The buyer-facing custom order REQUEST FORM (where buyers describe what they want from scratch) is separate from a seller listing a "custom" product type. A seller listing a custom product means "I can make personalised bracelets." The request form means "I want something made from scratch, find me a seller."

6.2 Creating a Product Listing
Only sellers with kyc_status = approved can create listings. Sellers without KYC see a locked state.
Required Fields
	•	Title — Max 100 characters
	•	Description — Max 2000 characters. Rich text (bold, bullet, line breaks).
	•	Price — in INR. Must be > 0.
	•	Product Type — direct / custom / made_to_order
	•	Category — one from a fixed list (see below)
	•	Occasion Tags — multi-select. A product can belong to multiple occasions.
	•	At least 1 photo — Max 8 photos. Max 10MB each. JPEG or PNG.

Optional Fields
	•	Discounted Price: If set, must be less than Price. A "% OFF" badge is automatically computed.
	•	Video: One product demo video. Max 100MB. MP4 or MOV.
	•	Delivery Estimate: Free text. e.g. "5-7 business days" or "Delivered within 3 days in Pune."
	•	Shipping Cost: Set by seller. 0 = free shipping. A "Free Shipping" badge shows if 0.
	•	Minimum Order Quantity: Default 1. Sellers can increase this for bulk-only products.
	•	Gift Wrap Available: Toggle. If on, buyer can opt into gift wrapping at checkout.
	•	Gift Wrap Price: If gift wrap is available, seller sets the price. Can be 0 (free wrapping).
	•	Personalisation Instructions: Shown to buyer at checkout for custom/made-to-order products. e.g. "Please provide the name to engrave."

Product Categories (Fixed List)
Category 1
Category 2
Category 3
Jewelry & Accessories
Home Décor
Wall Art & Prints
Candles & Fragrance
Ceramics & Pottery
Textiles & Fabrics
Bags & Leather Goods
Stationery & Paper
Hampers & Gift Boxes
Wedding & Bridal
Baby & Kids
Food & Edibles
Plants & Planters
Tech Accessories
Eco-Friendly
Corporate Gifts
Festive Specials
Custom / Personalised

Occasion Tags (Multi-select)
A product can belong to multiple occasions simultaneously. e.g. A personalised mug can be tagged Birthday AND Anniversary AND Thank You.
Birthday
Anniversary
Wedding
Housewarming
Baby Shower
Thank You
Diwali
Rakhi
Christmas
New Year
Valentine's Day
Corporate / Office
Work Anniversary
Employee Gift
Just Because
Get Well Soon

6.3 Product Variants
Sellers can define variants for their product. Variants are single-dimension (not a full matrix). Examples: Size, Colour, Material, Finish, Quantity.
How Variants Work
	•	Seller sets a "Variant Type" — free text name, e.g. "Size" or "Colour"
	•	Seller adds variant options, each with its own price modifier and stock status
	•	Example: Size → Small (₹0 modifier, In Stock), Medium (+₹50, In Stock), Large (+₹100, Out of Stock)
	•	On the product page, buyer sees a picker for the variant type
	•	Price updates dynamically as buyer selects

6.4 Stock & Availability
Status
What It Means
In Stock
Product is available. Buyer can add to cart and checkout immediately.
Out of Stock
Product is unavailable. "Notify Me" button shown. Buyer can leave their email.
Made to Order
Product exists but is made fresh. No inventory. CTA changes to "Request to Order". Buyer fills a lightweight form. Seller confirms availability and timeline via chat.

6.5 Scheduling — Not in Scope
Sellers cannot schedule a post to publish at a future time. All posts are either draft (not visible) or published (visible) with no scheduled state.

6.6 Database Schema
Table: products
Column
Type
Nullable
Description
id
uuid (PK)
No
Auto-generated UUID
seller_id
uuid (FK → profiles.id)
No
The seller who owns this product
title
text
No
Product title
description
text
Yes
Rich text description
product_type
text
No
direct | custom | made_to_order
category
text
No
One from the fixed category list
occasion_tags
text[]
No
Array of occasion tags
price
numeric(10,2)
No
Base price in INR
discounted_price
numeric(10,2)
Yes
Sale price. Must be < price if set.
shipping_cost
numeric(10,2)
No
Default 0. 0 = free shipping.
min_order_qty
integer
No
Default 1. Minimum units per order.
stock_status
text
No
in_stock | out_of_stock | made_to_order
images
text[]
No
Array of Supabase Storage URLs. Min 1, max 8.
video_url
text
Yes
Single video URL
thumbnail_url
text
No
First image auto-set as thumbnail
delivery_estimate
text
Yes
e.g. "5-7 business days"
personalisation_instructions
text
Yes
Instructions shown at checkout for custom types
gift_wrap_available
boolean
No
Default false
gift_wrap_price
numeric(10,2)
Yes
Price of gift wrapping. 0 = free.
is_published
boolean
No
Default false. True = visible to buyers.
is_archived
boolean
No
Default false. Archived products not shown.
views_count
integer
No
Default 0. Incremented on product page view.
avg_rating
numeric(3,2)
Yes
Computed and cached from reviews
review_count
integer
No
Default 0. Cached count.
created_at
timestamptz
No
Auto-set
updated_at
timestamptz
No
Auto-updated

Table: product_variants
Column
Type
Nullable
Description
id
uuid (PK)
No
Auto-generated UUID
product_id
uuid (FK → products.id)
No
Parent product
variant_type
text
No
e.g. "Size", "Colour", "Material"
variant_name
text
No
e.g. "Small", "Red", "Gold"
price_modifier
numeric(10,2)
No
Added to base price. Can be 0 or negative.
stock_status
text
No
in_stock | out_of_stock | made_to_order
sort_order
integer
No
Display order of this variant option

Table: product_notify_me
Stores buyer email for out-of-stock notifications.
Column
Type
Nullable
Description
id
uuid (PK)
No

product_id
uuid (FK → products.id)
No

buyer_id
uuid (FK → profiles.id)
Yes
Null if guest notification
email
text
No
Email to notify when back in stock
notified_at
timestamptz
Yes
Set when notification email is sent
created_at
timestamptz
No


6.7 DDD Structure
src/
  domain/products/
    entities/
      Product.ts
      ProductVariant.ts
    value-objects/
      Money.ts              ← INR amount with validation (> 0, max 2 decimal places)
      ProductType.ts        ← Enum: direct | custom | made_to_order
      StockStatus.ts        ← Enum: in_stock | out_of_stock | made_to_order
    repositories/
      IProductRepository.ts ← findById, findBySeller, search, create, update, archive
    services/
      ProductPublishService.ts ← Checks KYC before allowing publish
  application/products/
    use-cases/
      CreateProduct.ts
      UpdateProduct.ts
      PublishProduct.ts
      ArchiveProduct.ts
      IncrementViewCount.ts
  presentation/
    (public)/products/[id]/
      page.tsx              ← SSR for SEO
    dashboard/products/
      page.tsx              ← Seller's product management list
      new/page.tsx          ← Create product form
      [id]/edit/page.tsx    ← Edit product form

7. Domain: Discovery, Feed & Search
Discovery is how buyers find products and sellers on Tinted. There are three entry points: the home feed, the search bar, and browse-by categories. All three work together.

7.1 Home Feed
The home feed is what buyers see when they open Tinted. It shows a curated mix of products from all sellers.
Feed Algorithm — Mixed Ranking
The feed is NOT purely chronological and NOT purely algorithmic. It's a mix:
	•	40% Personalised: Products matching the buyer's past order categories, wishlist categories, and search history.
	•	30% Trending: Products with the most orders in the last 7 days.
	•	20% New Arrivals: Products created in the last 14 days.
	•	10% Verified Sellers: Products from verified sellers that haven't been seen yet by this user.

ℹ️ Info: For new users with no history, the feed defaults to: 50% Trending + 30% New Arrivals + 20% Verified Sellers.

Feed Components (Top to Bottom)
	•	Search bar (always pinned at top)
	•	Occasion chips — horizontal scroll: Birthday · Anniversary · Wedding · Diwali · Corporate · All
	•	Hero banner / seasonal collection (if active, managed by admin)
	•	"Trending this week" horizontal scroll of product cards
	•	Main product grid — infinite scroll
	•	"New from sellers you might like" section

Guest Access
Unauthenticated users can browse the full feed and view product detail pages. They cannot: add to cart, wishlist, checkout, or chat. A gentle "Sign in to continue" prompt appears when they try to do any of these.

7.2 Browse by Category / Occasion / Recipient
These are pre-configured search filters surfaced as browse pages. No new backend logic — they use the existing search API with pre-set parameters.
Browse Pages
URL
Description
/browse/occasion/birthday
Products with "Birthday" in occasion_tags
/browse/occasion/wedding
Products with "Wedding" in occasion_tags
/browse/occasion/corporate
Products in Corporate Gifts category
/browse/recipient/for-her
Products tagged for female recipients
/browse/category/jewelry
Products in Jewelry & Accessories category
/browse/under-500
Products with price ≤ 500
/browse/new-arrivals
Products created in last 14 days, sorted by date
/browse/trending
Products sorted by order count last 7 days
/browse/verified-sellers
Products from verified sellers only

7.3 Search
Search Behaviour
	•	Debounce: 400ms — search fires 400ms after the user stops typing
	•	Suggestions: Appear after 2+ characters. Shows up to 4 product titles + 4 store names.
	•	Full search: Fires after 3+ characters or when user presses Enter.

Search Filters
Filter
Options
Category
Any from the fixed category list
Occasion
Any occasion tag
Price Range
Min price, Max price (INR)
Product Type
direct | custom | made_to_order
Seller Type
Any | Verified only | Bulk-ready only
Rating
Any | 4★+ | 3★+
Sort By
Relevance (default) | Price: Low to High | Price: High to Low | Newest | Most Popular
Location
Based in [City] — filters by seller's city

Search Results Page Layout
	•	Active filter pills at top — click to remove individual filters
	•	Result count: "124 products found"
	•	Seller Ribbon (page 1 only) — horizontal scroll of matching sellers with avatar, name, rating
	•	Product grid — 2 columns on mobile, 3-4 on desktop
	•	Infinite scroll / pagination

Empty Search State
If search returns 0 results:
	•	Headline: "No results for '[query]'"
	•	Suggestion: "Try different keywords or browse by category."
	•	Category chips: Show 6 popular category buttons below the message.

7.4 Location-Based Filtering
Buyers can filter products by seller location. Implementation:
	•	Buyer grants location permission (optional, asked once)
	•	OR buyer types a city in the location filter
	•	Search results filter by seller_profiles.city = inputCity
	•	Shown as a filter pill: "Near Pune ×"

7.5 Trending & New Arrivals — Computation
Both are computed automatically from existing data:
	•	Trending: Products with the highest count of orders in the last 7 days. Recomputed every hour via Supabase Edge Function.
	•	New Arrivals: products WHERE is_published = true AND created_at > NOW() - INTERVAL '14 days', sorted DESC.

7.6 Schema
Table: search_logs
Column
Type
Nullable
Description
id
uuid (PK)
No

query
text
No
The search term entered
user_id
uuid (FK → profiles.id)
Yes
Null for guest searches
result_count
integer
No
How many results were returned
filters_applied
jsonb
Yes
Snapshot of active filters
created_at
timestamptz
No


7.7 DDD Structure
src/
  domain/discovery/
    entities/
      SearchQuery.ts
      SearchResult.ts
    services/
      SearchRankingService.ts   ← Applies relevance scoring
      FeedCurationService.ts    ← Assembles the home feed
  application/discovery/
    use-cases/
      SearchProducts.ts
      GetHomeFeed.ts
      GetSuggestions.ts
      BrowseByOccasion.ts
      BrowseByCategory.ts
      LogSearch.ts
  presentation/
    (public)/
      page.tsx                  ← Home feed
      search/page.tsx           ← Search results
      browse/[...filters]/
        page.tsx                ← Browse pages (SSG for common combos)

8. Domain: Gift Quiz & Recommendation
The Gift Quiz helps buyers who don't know what to buy. It asks 4 quick questions and returns relevant products. Powered by Claude AI.

8.1 Quiz Flow
	•	Buyer clicks "Not sure what to gift?" — available on home feed and empty search state
	•	Quiz overlay / modal opens with 4 questions (one screen, button-based answers)
	•	Buyer answers all 4 and clicks "Find Gifts"
	•	Results page shows filtered products

8.2 Questions
#
Question
Options
Maps To
1
Who is it for?
Her · Him · Couple · Parents · Colleague · Kid · Anyone
Recipient filter
2
What's the occasion?
Birthday · Anniversary · Wedding · Thank You · Diwali · Just Because · Corporate
occasion_tags filter
3
What's your budget?
Under ₹500 · ₹500–₹2000 · ₹2000–₹5000 · Above ₹5000
price range filter
4
Any preference?
Personalised · Eco-Friendly · Handmade · Luxury · Surprise Me
category / tag filter

8.3 AI-Powered Result Interpretation
The quiz answers are sent to the Claude API. Claude interprets the combination and returns a structured query that maps to the search API.
Claude Prompt Structure
System: You are Tinted's gift recommendation engine. Given a user's answers to 4 quiz 
questions, return a JSON search query object with these fields:
{
  "occasion_tags": string[],
  "category": string | null,
  "min_price": number,
  "max_price": number,
  "tags": string[],        // additional quality tags
  "sort_by": string        // "trending" | "rating" | "newest"
  "explanation": string    // 1-sentence explanation shown to user
}
 
Only return valid JSON. No markdown, no preamble.
 
User answers:
- Recipient: [answer]
- Occasion: [answer]
- Budget: [answer]
- Preference: [answer]

ℹ️ Info: The explanation field is shown to the user as: "We're showing you [explanation]". This makes the results feel intentional and personalised.

8.4 Results Page
The results page shows:
	•	Headline: "Great picks for [Recipient]'s [Occasion]"
	•	AI explanation: e.g. "We're showing you personalised handmade gifts under ₹2000"
	•	Product grid: Same grid as search results. Filterable. Infinite scroll.
	•	Not what you're looking for?: Link to retake the quiz or go to full search.

8.5 DDD Structure
src/
  domain/gift-quiz/
    entities/
      QuizAnswers.ts
      QuizResult.ts
    services/
      QuizInterpretationService.ts  ← Calls Claude API, maps to SearchQuery
  application/gift-quiz/
    use-cases/
      RunGiftQuiz.ts
  presentation/
    quiz/page.tsx
    quiz/results/page.tsx

9. Domain: Cart & Checkout
The cart allows buyers to collect multiple products before purchasing. Checkout splits the cart by seller, processes one payment, and creates one order per seller group.

9.1 Cart Rules
	•	Persistence: Cart is saved server-side. Survives browser close, logout, device switch.
	•	Quantity: Default 1 per item. Can be increased if seller's min_order_qty > 1.
	•	Duplicate prevention: Adding the same product variant twice increases quantity instead of creating a duplicate row.
	•	Seller restriction: Sellers cannot add products to cart. Cart icon hidden for sellers.
	•	Out of stock: Out-of-stock products cannot be added to cart. The Add to Cart button is disabled.
	•	Made to Order: MTO products cannot be added to cart. They go through the Request to Order flow instead.

9.2 Cart Item Actions
Action
Behaviour
Add to Cart
Adds 1 unit. Badge on cart icon increments immediately (optimistic). Server confirms.
Remove from Cart
Removes the item. Immediate UI update (optimistic).
Change Quantity
Buyer can increment/decrement. Min = seller's min_order_qty. Max = 99.
Save for Later
Moves item from cart to wishlist. Future scope.
Already in Cart
If buyer tries to add same item again: show "Already in cart" toast. Badge does not double-count.

9.3 Checkout — Per-Seller Grouping
When the buyer proceeds to checkout, the cart is split into groups by seller. Each group becomes one order.
Example
Cart has: Product A from SellerX, Product B from SellerX, Product C from SellerY
	•	Group 1 (SellerX): Product A + Product B → creates Order #1001
	•	Group 2 (SellerY): Product C → creates Order #1002
	•	One Razorpay payment for the total (Product A + B + C + their shipping costs)
	•	Internally: 2 orders created in one transaction. Both share a checkout_session_id.

9.4 Checkout Flow — Step by Step
	•	Buyer clicks "Proceed to Checkout" from cart
	•	Address selection screen — buyer picks from saved addresses or adds new one
	•	Order summary per seller group — shows items, subtotal per group, shipping per group
	•	Gift options — per seller group:
	•	Gift message field (plain text, max 200 characters)
	•	Gift wrapping toggle (only shown if seller has gift_wrap_available = true on at least one product in the group)
	•	Note to seller field (max 300 characters)
	•	Price breakdown — subtotal + all shipping costs + gift wrapping costs = total
	•	Razorpay payment screen
	•	On payment success → orders created, cart cleared, confirmation screen

9.5 Gift Message & Gift Wrapping — Per Seller Group
Each seller group in the checkout has its own gift message and gift wrapping option. This is because each seller group is a separate order going to the same or different sellers.
	•	Gift Message: Free text. Max 200 characters. Stored on the order. Shown to the seller in their order detail. Example: "Happy Birthday Priya! — With love, Arjun"
	•	Gift Wrapping: Toggle. Only visible if at least one product in the group has gift_wrap_available = true. If enabled, gift_wrap_price is added to the order total for that group.

9.6 Minimum Order Quantity Enforcement
Any seller can set min_order_qty on a product. Default is 1. If a seller sets MOQ = 50:
	•	The quantity input minimum is 50, not 1
	•	A label shows: "Minimum order: 50 units"
	•	Checkout blocks proceed if quantity < MOQ

9.7 Payment Failure Handling
⏳ TBD: What happens when payment fails mid-checkout is pending a product decision. Options: (A) Hold cart items for 15 minutes and allow retry, (B) Release items immediately and show retry prompt. Will be confirmed before implementation.

9.8 Saved Addresses
Buyers can save 3–4 addresses. Each address has:
	•	Label: e.g. "Home", "Office", "Mom's Place"
	•	Line 1 + Line 2: Street address
	•	City, State, Pincode
	•	Is Default: One address can be default — auto-selected at checkout

9.9 Database Schema
Table: cart_items
Column
Type
Nullable
Description
id
uuid (PK)
No

buyer_id
uuid (FK → profiles.id)
No

product_id
uuid (FK → products.id)
No

variant_id
uuid (FK → product_variants.id)
Yes
Null if product has no variants
quantity
integer
No
Default 1. Capped by min_order_qty.
created_at
timestamptz
No

updated_at
timestamptz
No


Unique Constraint
UNIQUE (buyer_id, product_id, variant_id)

Table: addresses
Column
Type
Nullable
Description
id
uuid (PK)
No

user_id
uuid (FK → profiles.id)
No

label
text
No
e.g. "Home", "Office"
line1
text
No
Street address line 1
line2
text
Yes
Street address line 2
city
text
No

state
text
No

pincode
text
No
6-digit Indian pincode
is_default
boolean
No
Default false. Only one per user can be true.
created_at
timestamptz
No


9.10 DDD Structure
src/
  domain/cart/
    entities/
      Cart.ts
      CartItem.ts
    value-objects/
      Quantity.ts        ← Validates quantity >= minOrderQty
    services/
      CartGroupingService.ts  ← Groups cart items by seller_id for checkout
      CheckoutSummaryService.ts ← Computes per-group totals including wrapping
    repositories/
      ICartRepository.ts
  application/cart/
    use-cases/
      AddToCart.ts
      RemoveFromCart.ts
      UpdateQuantity.ts
      GetCart.ts
      ProceedToCheckout.ts   ← Groups items, prepares checkout session
  presentation/
    cart/page.tsx
    checkout/
      page.tsx               ← Address + order summary
      confirmation/page.tsx  ← Post-payment success

10. Domain: Orders
Tinted has three distinct order types. Each has a different lifecycle. All share the same orders table with type-specific fields used when relevant.

10.1 Order Types Overview
Type
Description
Initiated By
direct
Buyer purchases a ready-made product at a listed price. Seller fulfils it.
Buyer at checkout
custom
Seller has a "custom" product listing. Buyer orders it and provides personalisation details at checkout.
Buyer at checkout
bulk_enquiry
Buyer or corporate buyer fills a bulk/corporate order form. Goes to multiple verified sellers simultaneously. Each interested seller opens an individual chat.
Buyer via Bulk Enquiry form
custom_request
Buyer fills a Custom Order Request form describing what they want from scratch. Broadcast to all verified sellers in relevant category. Verified sellers can respond by opening a chat.
Buyer via Custom Request form

10.2 Direct Order Lifecycle
Status Flow
pending → paid → processing → shipped → delivered → completed
Status Descriptions
Status
Description & Who Sets It
pending
Order created but payment not yet confirmed. Auto-set on order creation.
paid
Payment confirmed by Razorpay webhook. Auto-set. Seller notified.
processing
Seller acknowledged and is preparing the order. Seller sets this.
shipped
Seller marked as shipped and added tracking URL. Seller sets this.
delivered
Buyer confirmed receipt. Buyer sets this.
completed
Order closed after delivery. Auto-set 7 days after delivered if no return request.
cancelled
Buyer cancelled within the 2-hour cancellation window. Buyer sets this.
return_requested
Buyer raised a return/refund request. Buyer sets this.
refunded
Return approved, refund processed. Admin or system sets this.

Cancellation Window
Buyer can cancel a direct order within 2 hours of placing it. After 2 hours, cancellation is no longer available. If the buyer needs to cancel after 2 hours, they must raise a dispute.

10.3 Custom Order Lifecycle (from Seller Listing)
Status Flow
pending → accepted → paid → processing → shipped → delivered → completed
This is the same as direct order except:
	•	pending: Seller receives the order and must accept before buyer can pay.
	•	accepted: Seller accepts and sets a final confirmed price (may differ from listing price). Buyer is notified and can now pay.
	•	declined: Seller declines the order. Buyer is notified. No payment taken.

Auto-Cancellation
If buyer does not pay within 48 hours of order being accepted, the order auto-cancels. Both buyer and seller are notified via email and in-app notification.

10.4 Custom Order REQUEST — New Feature
This is distinct from a seller's custom product listing. It is a buyer-initiated broadcast looking for a seller who can make something from scratch.
Buyer Side — Submitting a Request
	•	Buyer clicks "Request Custom Order" (available in nav and on seller profiles)
	•	Fills the Custom Order Request Form:
	•	What do you want made? (title, max 100 chars)
	•	Category (pick from fixed list)
	•	Description (max 500 chars)
	•	Budget (INR range — min/max)
	•	When do you need it by? (date picker)
	•	Reference images (up to 3, optional)
	•	Request is saved to custom_order_requests table
	•	Broadcast to all verified sellers in the matching category
	•	Buyer sees: "Your request is live. Sellers will reach out soon."

Seller Side — Viewing & Responding to Requests
	•	Verified sellers see a "Custom Requests" inbox on their dashboard
	•	Each request shows: title, category, budget, deadline, description, reference images
	•	Non-verified sellers see the same inbox but with a locked "Respond" button and a "Get Verified to Respond" CTA
	•	Verified seller clicks "Respond" on a request
	•	A new chat thread opens between this seller and the buyer, with the original request attached as context at the top of the chat
	•	Multiple sellers can respond to the same request — each gets their own independent chat with the buyer
	•	Buyer reviews the chats from interested sellers and decides who to work with
	•	Once buyer selects a seller, the custom order is negotiated and placed through the chat (same flow as existing custom order chat)

10.5 Bulk / Corporate Order Enquiry
Flow
	•	Corporate buyer or bulk buyer clicks "Bulk Order Enquiry" on any product or on the corporate gifting page
	•	Fills the Bulk Enquiry Form:
	•	Product(s) of interest (can reference specific listings or be general)
	•	Quantity required
	•	Budget per unit (INR)
	•	Delivery deadline
	•	Branding requirements (logo placement, custom packaging) — optional
	•	Additional notes
	•	Form submitted → saved to bulk_enquiries table
	•	Broadcast to all verified, bulk-ready sellers in the relevant category
	•	Each interested seller clicks "Respond" → opens individual chat with context
	•	Multiple sellers can bid — buyer reviews and selects

10.6 Database Schema
Table: orders
Column
Type
Nullable
Description
id
uuid (PK)
No

buyer_id
uuid (FK → profiles.id)
No

seller_id
uuid (FK → profiles.id)
No

product_id
uuid (FK → products.id)
Yes
Null for custom_request orders
variant_id
uuid (FK → product_variants.id)
Yes

order_type
text
No
direct | custom | custom_request | bulk_enquiry
status
text
No
See status flow above
quantity
integer
No
Default 1
unit_price
numeric(10,2)
No
Price per unit at time of order
total_price
numeric(10,2)
No
unit_price × quantity + shipping + gift_wrap
shipping_cost
numeric(10,2)
No
Shipping for this order
gift_wrap_cost
numeric(10,2)
No
Default 0
platform_fee
numeric(10,2)
No
1% of total_price — computed at checkout
gift_message
text
Yes
Buyer's gift message to include with the order
note_to_seller
text
Yes
Buyer's private note to the seller
personalisation_details
text
Yes
Buyer's personalisation input for custom orders
address_id
uuid (FK → addresses.id)
No
Delivery address
checkout_session_id
uuid
Yes
Links orders from same cart checkout
tracking_url
text
Yes
Courier tracking link, set by seller on ship
estimated_delivery_date
date
Yes
Set by seller when marking as shipped
cancelled_at
timestamptz
Yes
When buyer cancelled
cancellation_reason
text
Yes

created_at
timestamptz
No

updated_at
timestamptz
No


Table: custom_order_requests
Column
Type
Nullable
Description
id
uuid (PK)
No

buyer_id
uuid (FK → profiles.id)
No

title
text
No
What the buyer wants
category
text
No
Category from fixed list
description
text
No
Detailed requirements
budget_min
numeric(10,2)
Yes

budget_max
numeric(10,2)
Yes

deadline
date
Yes

reference_images
text[]
Yes
Array of storage URLs
status
text
No
open | in_progress | closed | expired
response_count
integer
No
How many sellers have responded
expires_at
timestamptz
No
Auto-set to created_at + 30 days
created_at
timestamptz
No


Table: bulk_enquiries
Column
Type
Nullable
Description
id
uuid (PK)
No

buyer_id
uuid (FK → profiles.id)
No

product_reference
text
Yes
Optional reference to a specific product
category
text
No

quantity
integer
No

budget_per_unit
numeric(10,2)
Yes

deadline
date
Yes

branding_requirements
text
Yes

notes
text
Yes

status
text
No
open | in_progress | closed
response_count
integer
No

created_at
timestamptz
No


10.7 DDD Structure
src/
  domain/orders/
    entities/
      Order.ts
      CustomOrderRequest.ts
      BulkEnquiry.ts
    value-objects/
      OrderStatus.ts
      Money.ts
    services/
      OrderFulfillmentService.ts    ← Status transition validation
      CancellationService.ts        ← Checks 2-hour window
      AutoCancelService.ts          ← Runs via Edge Function (48h payment timeout)
      RequestBroadcastService.ts    ← Sends custom requests to verified sellers
  application/orders/
    use-cases/
      PlaceDirectOrder.ts
      PlaceCustomOrder.ts
      SubmitCustomRequest.ts
      RespondToCustomRequest.ts
      SubmitBulkEnquiry.ts
      RespondToBulkEnquiry.ts
      CancelOrder.ts
      MarkAsShipped.ts
      ConfirmDelivery.ts
  presentation/
    orders/
      [id]/page.tsx
      history/page.tsx
    dashboard/orders/page.tsx         ← Seller order management
    custom-requests/page.tsx          ← Buyer's request form
    dashboard/custom-requests/page.tsx ← Seller's request inbox

11. Domain: Payments
Tinted uses Razorpay as its payment gateway. All payments flow through Razorpay and are confirmed via webhooks before orders are created.

11.1 Supported Payment Methods at Launch
	•	UPI: GPay, PhonePe, BHIM, Paytm, and all UPI apps
	•	Cards: Visa, Mastercard, RuPay (credit and debit)
Net Banking and Wallets may be added in Phase 2.

11.2 Payment Flow
	•	Buyer reaches the final checkout screen with order summary and total
	•	Frontend calls POST /api/payments/create-order → Backend creates a Razorpay Order with the exact amount
	•	Frontend initialises Razorpay checkout SDK with the order_id
	•	Buyer completes payment on Razorpay's UI (UPI or card)
	•	Razorpay sends payment.captured webhook to POST /api/webhooks/razorpay
	•	Backend verifies webhook signature using Razorpay secret key
	•	On verified success: All orders in the checkout session created atomically in one DB transaction. Cart cleared. Confirmation email sent.
	•	Frontend polls or receives realtime update → redirects to confirmation screen

⚠️ Note: Orders are NEVER created before payment is confirmed. The Razorpay webhook is the single source of truth. Frontend optimism (showing success before webhook) is not used for order creation.

11.3 Razorpay Order Creation
// POST /api/payments/create-order
// Called by frontend before showing Razorpay SDK
 
Request:
{
  checkout_session_id: string,  // UUID linking cart items
  amount_paise: number,         // Total in paise (₹560 = 56000 paise)
  currency: "INR"
}
 
Response:
{
  razorpay_order_id: string,    // e.g. "order_Kxxxxxxxxxx"
  amount_paise: number,
  currency: "INR",
  key_id: string                // Razorpay public key for SDK init
}

11.4 Webhook Handling
// POST /api/webhooks/razorpay
 
1. Verify X-Razorpay-Signature header using HMAC-SHA256
2. If invalid signature: return 400, log security alert
3. Parse event type:
   - payment.captured → create orders, clear cart, send emails
   - payment.failed   → log failure, notify buyer, do NOT create orders
   - refund.processed → update order status to refunded
 
Security: Webhook endpoint is NOT behind auth middleware.
          It uses signature verification instead.

11.5 Database Schema
Table: payments
Column
Type
Nullable
Description
id
uuid (PK)
No

checkout_session_id
uuid
No
Links to all orders from this checkout
buyer_id
uuid (FK → profiles.id)
No

razorpay_order_id
text
No
Razorpay's order ID
razorpay_payment_id
text
Yes
Set after payment captured
amount_paise
bigint
No
Total in paise
currency
text
No
Always "INR"
status
text
No
created | captured | failed | refunded
failure_reason
text
Yes
Razorpay failure description
webhook_received_at
timestamptz
Yes
When webhook arrived
created_at
timestamptz
No


11.6 Commission Deduction
Platform commission is 1%. It is computed at checkout and stored on each order as platform_fee.
platform_fee = ROUND(total_price * 0.01, 2)
 
Example:
Order total = ₹560
Platform fee = ₹5.60
Seller payout = ₹560 - ₹5.60 = ₹554.40

11.7 DDD Structure
src/
  domain/payments/
    entities/
      Payment.ts
    value-objects/
      Money.ts
    services/
      PaymentVerificationService.ts  ← Verifies Razorpay webhook signature
  application/payments/
    use-cases/
      CreateRazorpayOrder.ts
      HandlePaymentWebhook.ts
      ProcessRefund.ts
  infrastructure/payments/
    razorpay/
      RazorpayClient.ts
  presentation/
    api/payments/create-order/route.ts
    api/webhooks/razorpay/route.ts

12. Domain: Seller Payouts
After an order is marked as delivered, Tinted processes a payout to the seller. The platform takes a 1% commission before transferring.

12.1 Payout Schedule
	•	Trigger: Order status changes to "delivered"
	•	Delay: T+2 business days after delivery confirmation
	•	Method: Bank transfer (NEFT). UPI as an alternative is TBD.
	•	Minimum threshold: TBD — will be decided before launch. Placeholder: no minimum at launch, every order triggers its own payout.

⏳ TBD: Payout minimum threshold (e.g. ₹200 accumulated before triggering) and UPI payout support — both pending decision. Razorpay Route or Cashfree Payouts can be used for automated bank transfers.

12.2 Payout Calculation
payout_amount = order.total_price - order.platform_fee
 
Example:
Order total = ₹560
Platform fee (1%) = ₹5.60
Seller receives = ₹554.40

12.3 Payout States
State
Description
pending
Order delivered, payout queued, T+2 window not yet passed
processing
Bank transfer initiated via Razorpay Route / Cashfree
paid
Transfer confirmed by bank. Seller sees payout in their dashboard.
failed
Transfer failed (wrong bank details, account closed). Seller notified. Admin reviews.
on_hold
Payout held due to open dispute on the order. Released when dispute resolved.

12.4 Database Schema
Table: payouts
Column
Type
Nullable
Description
id
uuid (PK)
No

seller_id
uuid (FK → profiles.id)
No

order_id
uuid (FK → orders.id)
No

gross_amount
numeric(10,2)
No
Order total before commission
platform_fee
numeric(10,2)
No
1% commission
net_amount
numeric(10,2)
No
Amount transferred to seller
status
text
No
pending | processing | paid | failed | on_hold
bank_reference
text
Yes
Bank transaction reference number
initiated_at
timestamptz
Yes
When transfer was triggered
paid_at
timestamptz
Yes
When transfer was confirmed
failure_reason
text
Yes

created_at
timestamptz
No


13. Domain: Chat & Messaging
Chat is the core communication layer of Tinted. Buyers and sellers communicate about orders, negotiate custom requests, and share media. On the web, chat is a fully dedicated page — not a widget.

13.1 Chat Architecture
	•	Backend: Supabase Realtime (PostgreSQL LISTEN/NOTIFY + websockets). Messages stored in the DB, not Firestore as in the mobile app.
	•	Chat ID: Deterministic — generated from sorted participant IDs + context type + context ID. Same two people always get the same chat thread.
	•	Chat Types: general (casual enquiry), order_linked (attached to an order), request_response (response to a custom order request or bulk enquiry)

13.2 Starting a Chat
Entry Point
How It Works
Product page → "Message Seller"
Opens chat with seller. Context: the product is attached.
Seller profile → "Message"
Opens general chat with seller. No product context.
Custom Request pool → "Respond"
Seller opens chat with buyer. The original request is pinned at the top.
Bulk Enquiry pool → "Respond"
Same as above, with the enquiry details pinned.
Order detail → "Message Seller/Buyer"
Chat linked to a specific order. Order card shown.

13.3 Message Types
Type
What It Is
text
Plain text message
image
Image upload — JPEG/PNG, max 10MB. Shown inline.
video
Video upload — MP4/MOV, max 50MB. Play button shown.
pdf
PDF attachment — e.g. catalog or spec sheet. Max 20MB. Download link shown.
order_card
System message: an order card with current status, progress stepper, action buttons.
request_context
System message: the original custom order request or bulk enquiry, shown at top of the chat thread as a pinned context card.
system
Platform-generated notification in the thread, e.g. "Order #1234 has been shipped."

13.4 Chat Page Layout
URL: /messages or /messages/[chatId]
	•	Left Panel: List of all conversations. Shows: partner avatar, name, last message preview, timestamp, unread count badge.
	•	Right Panel: The active conversation. Messages in chronological order (oldest at top). Send input with attachment button at bottom.
	•	Mobile: Full-screen message list → tap to open full-screen conversation.

13.5 Unread Count
Unread counts are tracked per user per chat. When a user opens a chat thread, all messages are marked as read.

13.6 Database Schema
Table: chats
Column
Type
Nullable
Description
id
uuid (PK)
No
Deterministic UUID from participants
participant_1_id
uuid (FK → profiles.id)
No
Lower UUID alphabetically
participant_2_id
uuid (FK → profiles.id)
No
Higher UUID alphabetically
chat_type
text
No
general | order_linked | request_response
context_id
uuid
Yes
order_id, request_id, or enquiry_id
last_message
text
Yes
Preview of last message
last_message_at
timestamptz
Yes

unread_count_p1
integer
No
Unread count for participant_1
unread_count_p2
integer
No
Unread count for participant_2
created_at
timestamptz
No


Table: messages
Column
Type
Nullable
Description
id
uuid (PK)
No

chat_id
uuid (FK → chats.id)
No

sender_id
uuid (FK → profiles.id)
No

message_type
text
No
text | image | video | pdf | order_card | request_context | system
content
text
No
Text content OR storage URL for media
metadata
jsonb
Yes
For order_card: order_id. For media: file_size, file_name.
is_read_by_recipient
boolean
No
Default false. Set true when recipient opens chat.
created_at
timestamptz
No


13.7 DDD Structure
src/
  domain/chat/
    entities/
      Chat.ts
      Message.ts
    value-objects/
      MessageType.ts
      ChatType.ts
    services/
      ChatIDService.ts        ← Deterministic ID generation
      UnreadCountService.ts   ← Tracks and clears unread
  application/chat/
    use-cases/
      StartChat.ts
      SendMessage.ts
      UploadChatMedia.ts
      MarkAsRead.ts
      GetChatHistory.ts
  presentation/
    messages/
      page.tsx                ← Chat list
      [chatId]/page.tsx       ← Active conversation
      components/
        MessageBubble.tsx
        OrderCard.tsx
        RequestContextCard.tsx
        MediaMessage.tsx

14. Domain: Reviews & Ratings
Reviews and ratings build trust in the Tinted marketplace. Buyers can review both the product they received and the seller they bought from.

14.1 Review Types
Type
What It Is
Product Review
A rating and comment about a specific product. Tied to a product_id. Requires a delivered or completed order for that product.
Vendor Review
A rating and comment about the seller's service, communication, and packaging. Tied to a seller_id and order_id. Requires a delivered or completed order from that seller.

14.2 Review Submission Rules
	•	Eligibility: Buyer must have a delivered or completed order for the product/seller they are reviewing.
	•	One review per order: A buyer can leave one product review and one vendor review per order.
	•	Timing: Review prompt shown 1 day after order is marked as delivered.
	•	Review window: Buyer can submit a review up to 60 days after delivery. After 60 days, the option expires.
	•	Edit window: Buyer can edit their review within 14 days of submission.

14.3 Review Content
	•	Star rating: 1–5 stars. Required.
	•	Comment: Text. Max 1000 characters. Required.
	•	Photos: Up to 3 photos. Optional. JPEG/PNG, max 5MB each.

14.4 Seller Reply
Sellers can reply to any review on their products or vendor profile. One reply per review. Reply can be edited within 7 days.
Seller reply is shown beneath the buyer's review in a visually distinct box labelled "Seller's Response".

14.5 Review Moderation
	•	Flag as inappropriate: Sellers can flag a review as fake or abusive. Goes to admin review queue.
	•	Admin decision: Admin can remove the review, warn the buyer, or dismiss the flag.
	•	Automatic filter: AI (Claude) screens review text for hate speech, profanity, personal information. Flagged reviews held for admin approval.

14.6 Rating Display
	•	Product page: Average rating + review count shown prominently below the title. Star distribution bars shown in the reviews section.
	•	Seller profile: Average vendor rating + review count shown in the header.
	•	Search results: Average rating shown on product card.

14.7 Database Schema
Table: product_reviews
Column
Type
Nullable
Description
id
uuid (PK)
No

product_id
uuid (FK → products.id)
No

buyer_id
uuid (FK → profiles.id)
No

order_id
uuid (FK → orders.id)
No
Verified eligibility check
rating
smallint
No
1–5
comment
text
No
Max 1000 chars
images
text[]
Yes
Array of storage URLs
seller_reply
text
Yes
Seller's public response
seller_replied_at
timestamptz
Yes

is_flagged
boolean
No
Default false. Seller flagged as inappropriate.
is_removed
boolean
No
Default false. Admin removed.
ai_moderation_status
text
Yes
approved | flagged | held_for_review
created_at
timestamptz
No

updated_at
timestamptz
No


Table: vendor_reviews
Same structure as product_reviews but with seller_id instead of product_id.
-- vendor_reviews mirrors product_reviews with these differences:
-- seller_id  uuid NOT NULL REFERENCES profiles(id)   (instead of product_id)
-- order_id   uuid NOT NULL                            (same — eligibility check)
-- All other columns identical

14.8 DDD Structure
src/
  domain/reviews/
    entities/
      ProductReview.ts
      VendorReview.ts
    services/
      ReviewEligibilityService.ts  ← Checks delivered order exists
      ReviewModerationService.ts   ← Claude API screening
    repositories/
      IProductReviewRepository.ts
      IVendorReviewRepository.ts
  application/reviews/
    use-cases/
      SubmitProductReview.ts
      SubmitVendorReview.ts
      ReplyToReview.ts
      FlagReview.ts
      ModerateReview.ts            ← Called by admin
  presentation/
    products/[id]/reviews/page.tsx
    shop/[slug]/reviews tab

15. Domain: Notifications
Tinted has three notification channels: in-app notification centre, email, and web push. Users control their preferences.

15.1 Notification Channels
Channel
Description
Opt-in Required?
In-App Centre
Bell icon in the nav. Persistent history of all notifications. Never expires unless manually dismissed.
No — always on
Email
Transactional emails for key events. Sent via Resend.
No — on by default. Buyer/seller can opt out of marketing emails.
Web Push
Browser push notifications. Shown even when tab is not open.
Yes — browser permission prompt shown on first login.

15.2 Events That Trigger Notifications
Event
Who Gets Notified
In-App
Email
Web Push
Order placed (direct/custom)
Seller
Yes
Yes
Yes
Order paid
Seller
Yes
Yes
Yes
Order accepted (custom)
Buyer
Yes
Yes
Yes
Order declined
Buyer
Yes
Yes
Yes
Order shipped
Buyer
Yes
Yes
Yes
Order delivered
Seller
Yes
Yes
No
Review received
Seller
Yes
Yes
No
Review reply received
Buyer
Yes
Yes
No
New chat message
Recipient
Yes
Yes (if offline)
Yes
Custom request responded to
Buyer
Yes
Yes
Yes
Payout processed
Seller
Yes
Yes
No
Payout failed
Seller
Yes
Yes
Yes
KYC approved
Seller
Yes
Yes
No
KYC rejected
Seller
Yes
Yes
Yes
Verification badge expiring (7 days)
Seller
Yes
Yes
No
Verification expired
Seller
Yes
Yes
Yes
Return request received
Seller
Yes
Yes
Yes
Dispute raised
Both parties
Yes
Yes
Yes
Dispute resolved
Both parties
Yes
Yes
Yes
Order auto-cancelled (48h timeout)
Both
Yes
Yes
Yes

15.3 In-App Notification Centre
	•	Location: Bell icon in the top navigation bar. Badge shows unread count.
	•	Content: Each notification shows: icon, message text, timestamp, a link to the relevant page.
	•	States: Unread (bold) and Read (normal). Clicking marks as read.
	•	Persistence: Notifications stay forever until manually dismissed ("Clear all" or individual dismiss).
	•	Realtime: New notifications appear instantly via Supabase Realtime subscription.

15.4 Database Schema
Table: notifications
Column
Type
Nullable
Description
id
uuid (PK)
No

user_id
uuid (FK → profiles.id)
No
Recipient
type
text
No
e.g. order_placed, message_received, payout_processed
title
text
No
Short notification headline
body
text
No
Full notification text
link
text
Yes
URL to navigate to when clicked
is_read
boolean
No
Default false
metadata
jsonb
Yes
Additional context, e.g. {order_id: "..."}
created_at
timestamptz
No


15.5 DDD Structure
src/
  domain/notifications/
    entities/
      Notification.ts
    value-objects/
      NotificationType.ts   ← Enum of all event types
    services/
      NotificationDispatchService.ts ← Decides which channels to use per event
  application/notifications/
    use-cases/
      SendNotification.ts
      MarkAsRead.ts
      ClearAllNotifications.ts
  infrastructure/notifications/
    email/
      ResendEmailService.ts
    push/
      WebPushService.ts
  presentation/
    components/NotificationBell.tsx
    notifications/page.tsx    ← Full notification history

16. Domain: Wishlist & Gift Lists
Buyers can save products to wishlists. They can have multiple named wishlists. Wishlists can be made public and shared as gift lists.

16.1 Wishlist Features
	•	Multiple wishlists: A buyer can create as many wishlists as they want, each with a custom name.
	•	Default wishlist: A "Saved Items" wishlist exists for every buyer from account creation.
	•	Add from anywhere: Heart icon on every product card and product detail page.
	•	Move to Cart: From any wishlist, tap "Add to Cart" — item moves from wishlist to cart.

16.2 Public Gift Lists
Any wishlist can be made public to share as a gift list.
Sharing Flow
	•	Buyer opens a wishlist and toggles "Make Public"
	•	A shareable link is generated: tinted.in/giftlist/[share_token]
	•	Buyer copies and shares this link (WhatsApp, Instagram, etc.)
	•	Anyone with the link can view the gift list — no login required
	•	They can click any product to purchase it directly

Gift List Rules
	•	Purchased items: When someone buys an item from the gift list, it is NOT hidden or marked as bought. Multiple people can buy the same item. This is a deliberate simplicity decision — no coordination complexity at launch.
	•	Expiry: Public gift lists do not expire unless the owner deletes or unpublishes them.

16.3 Database Schema
Table: wishlists
Column
Type
Nullable
Description
id
uuid (PK)
No

buyer_id
uuid (FK → profiles.id)
No

name
text
No
e.g. "Saved Items", "Birthday Wishlist"
is_public
boolean
No
Default false
share_token
uuid
Yes
Generated when is_public set to true. Unique.
created_at
timestamptz
No


Table: wishlist_items
Column
Type
Nullable
Description
id
uuid (PK)
No

wishlist_id
uuid (FK → wishlists.id)
No

product_id
uuid (FK → products.id)
No

created_at
timestamptz
No

UNIQUE (wishlist_id, product_id)

16.4 DDD Structure
src/
  domain/wishlist/
    entities/
      Wishlist.ts
      WishlistItem.ts
    services/
      GiftListSharingService.ts   ← Generates share_token
  application/wishlist/
    use-cases/
      CreateWishlist.ts
      AddToWishlist.ts
      RemoveFromWishlist.ts
      MoveToCart.ts
      MakePublic.ts
      ViewGiftList.ts             ← Public, no auth required
  presentation/
    wishlist/page.tsx
    wishlist/[id]/page.tsx
    giftlist/[token]/page.tsx     ← Public gift list (SSR)

17. Domain: Corporate Gifting
Corporate gifting is a separate experience layer within Tinted. It serves companies placing bulk, branded, or recurring gift orders. Corporate buyers access this through a dedicated section of the platform.

17.1 Corporate Gifting Browse Section
A dedicated /corporate page with its own navigation and product curations.
Browse Dimensions
	•	By Occasion: Work Anniversary · Employee Welcome Kit · Rewards & Recognition · Diwali · Christmas · New Year · Women's Day
	•	By Recipient: For Employees · For Clients · For Executives · For Teams
	•	By Price per Unit: Under ₹500 · ₹500–₹1500 · ₹1500–₹3000 · Above ₹3000
	•	By Product Type: Branded Gifts · Eco-Friendly · Hampers · Stationery · Tech Gifts · Food & Gourmet

17.2 Corporate Features
Bulk Order Enquiry
Covered in Domain 10 (Orders). Corporate buyers access it from the product page or the /corporate page.

Branded Gifts
Some sellers opt into accepting branding requests (their own toggle). Corporate buyers can filter to "Accepts Branding". They can specify branding requirements in the bulk enquiry form.

GST Invoice
Corporate buyers with a GST number on their profile get a GST-compliant invoice PDF auto-generated for every order. Available for download from order history.

Bulk-Ready Seller Filter
Corporate buyers can filter search results to show only is_bulk_ready = true sellers.

17.3 Database Schema Additions
-- On products table (already exists, just confirming):
-- min_order_qty integer NOT NULL DEFAULT 1
-- gift_wrap_available boolean NOT NULL DEFAULT false
 
-- On seller_profiles (already exists):
-- is_bulk_ready boolean NOT NULL DEFAULT false
 
-- New: Track branding capability on products
ALTER TABLE products
  ADD COLUMN accepts_branding boolean NOT NULL DEFAULT false;

17.4 DDD Structure
src/
  presentation/
    (public)/corporate/
      page.tsx              ← SSR corporate gifting landing page
      components/
        CorporateBrowse.tsx
        BulkEnquiryForm.tsx
    dashboard/bulk-requests/
      page.tsx              ← Seller's bulk enquiry inbox

18. Domain: Collections & Seasonal
Collections are curated groupings of products. They appear on the home feed as banners and browse sections. Both admins and sellers can create collections.

18.1 Who Creates Collections
	•	Admin collections: Platform-level. E.g. "Diwali Gifting 2025", "New Arrivals This Week", "Wedding Season". Shown on the home feed banner and as featured sections.
	•	Seller collections: Sellers can create named collections from their own products. E.g. "Our Bestsellers", "Under ₹500". Shown on their storefront only.

18.2 Homepage Collections
4 collections are shown on the homepage at any given time. Admin picks which 4 from the admin panel. They appear as:
	•	A hero banner (the first / featured collection)
	•	3 horizontal scroll sections below the feed

18.3 No Auto-Expiry
Collections do not have an expiry date or auto-publish date. Admin manually activates and deactivates them from the admin panel. This keeps it simple and avoids scheduling complexity.

18.4 Database Schema
Table: collections
Column
Type
Nullable
Description
id
uuid (PK)
No

created_by
uuid (FK → profiles.id)
No
Admin or seller who created it
collection_type
text
No
platform | seller
name
text
No
e.g. "Diwali Gifting 2025"
description
text
Yes

cover_image_url
text
Yes
Banner image for this collection
is_active
boolean
No
Default false. Set to true to show on homepage.
is_featured
boolean
No
Default false. Featured = shown in hero banner.
sort_order
integer
Yes
Order of appearance on homepage (1–4)
created_at
timestamptz
No


Table: collection_products
Column
Type
Nullable
Description
id
uuid (PK)
No

collection_id
uuid (FK → collections.id)
No

product_id
uuid (FK → products.id)
No

sort_order
integer
No
Position of product within collection
added_at
timestamptz
No


18.5 DDD Structure
src/
  domain/collections/
    entities/
      Collection.ts
      CollectionProduct.ts
  application/collections/
    use-cases/
      CreateCollection.ts
      AddProductToCollection.ts
      ActivateCollection.ts
      FeatureCollection.ts
      SetHomepageCollections.ts   ← Admin picks which 4 show on homepage
  presentation/
    admin/collections/page.tsx
    dashboard/collections/page.tsx  ← Seller's collections
    browse/collections/[id]/page.tsx

19. Domain: Seller Analytics Dashboard
The analytics dashboard gives sellers deep insight into their business performance. It is the home page for all seller accounts. Web version is more detailed than mobile.

19.1 Dashboard Sections
Key Metrics Strip (Always Visible)
Always shown at the top regardless of which section is open:
	•	Total Revenue (selected period)
	•	Total Orders
	•	Average Order Value (AOV)
	•	Conversion Rate (views → orders)
	•	Repeat Customer Rate
	•	Average Response Time

Period Picker
7 Days · 30 Days · 90 Days · All Time. Default: 30 Days.

19.2 Metrics Covered
Section
Metrics
Revenue Analytics
Total revenue, growth vs. previous period, revenue by product, revenue by category, revenue by price range (₹0-500 / ₹500-2000 / ₹2000-5000 / ₹5000+)
Order Analytics
Total orders, orders by status breakdown (completed/cancelled/active/pending), average order value, cancellation rate
Product Performance
Best-selling products (by quantity), top revenue products, low-conversion products (high views, low sales), out-of-stock frequency
Customization Analytics
% custom vs direct orders, popular customisation categories, avg price difference custom vs direct
Customer Analytics
Total unique buyers, new vs returning buyers, repeat purchase rate, customer lifetime value, top customers by spend
Review Analytics
Average rating, star distribution, total reviews, recent review sentiment (AI-computed: positive / neutral / negative)
Pricing Analytics
Revenue by price range, discount impact on conversion, price vs. conversion correlation
Time-Based Trends
Daily revenue chart, orders by day of week heatmap, seasonal spikes
Drop-off Detection
High-view low-sale products, cart abandonment by product, products with high return rates
Response & Fulfilment
Average response time to messages, average time to ship, fulfilment rate

19.3 Export
	•	CSV Export: Each section has a "Download CSV" button. Exports the raw data for the selected period.
	•	PDF Export: Full dashboard snapshot as a PDF. Useful for sharing with accountants or business partners.

19.4 Competitor Comparison
	•	Anonymous benchmarking: Seller can see how their key metrics compare to platform averages. E.g. "Your avg rating is 4.2 vs platform average of 4.0." Individual seller data is never revealed.

19.5 DDD Structure
src/
  domain/analytics/
    entities/
      AnalyticsReport.ts
    services/
      RevenueAnalyticsService.ts
      OrderAnalyticsService.ts
      ProductPerformanceService.ts
      CustomerAnalyticsService.ts
      SentimentService.ts        ← Claude API: review text sentiment
  application/analytics/
    use-cases/
      GetDashboardData.ts        ← Aggregates all sections
      ExportCSV.ts
      ExportPDF.ts
  presentation/
    dashboard/
      page.tsx                   ← Main analytics dashboard
      components/
        RevenueChart.tsx
        OrderBreakdown.tsx
        ProductPerformance.tsx
        CustomerInsights.tsx
        TrendsHeatmap.tsx

20. Domain: Returns & Refunds
Tinted accepts returns only for damaged or wrong items received. All other sales are final. This protects sellers of handmade products while giving buyers recourse for genuine problems.

20.1 Return Policy
	•	Eligible: Item arrived damaged. Wrong item received (different product or variant from what was ordered).
	•	Not eligible: Buyer changed their mind. Product looks different from photo (subjective). Personalised/custom items (unless damaged/wrong).
	•	Window: Buyer must report within 3 days of order being marked as delivered.

20.2 Return Request Flow
	•	Buyer goes to order detail → "Report an Issue"
	•	Selects reason: "Damaged item received" or "Wrong item received"
	•	Uploads photos of the item (required, 1–5 photos)
	•	Adds description (optional, max 500 chars)
	•	Submits return request
	•	Seller receives notification: "Return request raised on Order #XXXX"
	•	Seller has 48 hours to respond: Accept Return or Dispute Return
	•	If seller accepts: refund processed to original payment method. Seller is notified with the deduction.
	•	If seller disputes or doesn't respond in 48 hours: case escalates to Tinted admin (Domain 21)

20.3 Refund Method
⏳ TBD: Refund destination is pending decision. Options: (A) Original payment method only (Razorpay refund API), (B) Tinted store credit as an option. Will be confirmed before implementation.

20.4 Database Schema
Table: return_requests
Column
Type
Nullable
Description
id
uuid (PK)
No

order_id
uuid (FK → orders.id)
No

buyer_id
uuid (FK → profiles.id)
No

seller_id
uuid (FK → profiles.id)
No

reason
text
No
damaged | wrong_item
description
text
Yes
Buyer's description
images
text[]
No
Evidence photos. Min 1 required.
status
text
No
pending | accepted | disputed | resolved | rejected
seller_response
text
Yes
Seller's response when accepting or disputing
admin_decision
text
Yes
Set if admin arbitrates
refund_amount
numeric(10,2)
Yes
Set when refund is processed
refund_status
text
Yes
pending | processed | failed
created_at
timestamptz
No

updated_at
timestamptz
No


21. Domain: Dispute Resolution
Disputes arise when a buyer and seller cannot resolve an issue between themselves. Tinted admin acts as the arbitrator.

21.1 Escalation Path
	•	Buyer raises return request (Domain 20)
	•	Seller disputes the return OR seller does not respond within 48 hours
	•	Case automatically escalated to Tinted admin dispute queue
	•	Admin reviews evidence: buyer's photos, description, order details, chat history
	•	Admin makes a decision within 72 hours of escalation
	•	Both parties notified of the decision

21.2 Admin Decision Options
Decision
What Happens
Full refund to buyer
Buyer receives 100% refund. Seller absorbs the loss. Deducted from next payout.
Partial refund to buyer
Admin sets a specific refund amount. Balance stays with seller.
No refund — in seller's favour
Buyer does not get a refund. Case closed.
Seller warning issued
Seller gets a formal warning. 3 warnings = automatic suspension review.
Seller suspension
Seller account suspended. All active orders cancelled. Admin handles buyer communication.

21.3 Database Schema
Table: disputes
Column
Type
Nullable
Description
id
uuid (PK)
No

return_request_id
uuid (FK → return_requests.id)
No

order_id
uuid (FK → orders.id)
No

buyer_id
uuid (FK → profiles.id)
No

seller_id
uuid (FK → profiles.id)
No

assigned_admin_id
uuid (FK → profiles.id)
Yes
Admin handling this dispute
status
text
No
open | under_review | resolved | closed
admin_decision
text
Yes
full_refund | partial_refund | no_refund | warning | suspension
admin_notes
text
Yes
Internal admin notes
resolution_amount
numeric(10,2)
Yes
If partial refund: the amount
resolved_at
timestamptz
Yes

created_at
timestamptz
No


22. Domain: Admin Panel
The admin panel is the internal operations centre for Tinted. All admins have the same level of access at launch. Superadmin is the only role that can create other admins.

22.1 Admin Panel Sections
Dashboard
	•	Real-time platform health: Orders placed today, active sellers, GMV (Gross Merchandise Value), open disputes, pending KYC reviews, pending seller verifications.
	•	Charts: Revenue trend (last 30 days), orders by day, top-selling categories.

Users
	•	View all buyers, sellers, and corporate buyers
	•	Search by email, name, or store name
	•	Suspend / unsuspend any account
	•	View account details, order history, review history

Sellers
	•	KYC Review Queue: Sellers who have submitted KYC. Admin reviews PAN and bank details. Approves or rejects.
	•	Verification Management: View all verification subscriptions. Active, expired, grace period.
	•	Seller warnings: Issue formal warnings. View warning history.

Orders
	•	View all orders — all statuses
	•	Filter by seller, buyer, date range, status
	•	Override order status in exceptional cases

Disputes
	•	Dispute queue with priority by age
	•	View full evidence: buyer photos, order details, chat transcript
	•	Issue decision with decision type and notes
	•	Trigger refund directly from dispute resolution

Reviews
	•	Review moderation queue: Reviews flagged by sellers or by AI screening
	•	Actions: Approve, Remove, Warn Buyer

Collections
	•	Create platform collections
	•	Set which 4 collections appear on homepage
	•	Feature one collection as hero banner

Analytics
	•	Platform-wide GMV, revenue, order counts
	•	Top sellers, top products, top categories
	•	Seller growth, buyer acquisition

Team
	•	View all admin accounts
	•	Invite new admin (superadmin only)
	•	Deactivate admin accounts (superadmin only)

22.2 Security
	•	2FA required: All admin actions require a valid 2FA session. Non-2FA admin sessions are blocked.
	•	Audit log: Every admin action is logged with admin_id, action, target, timestamp.

22.3 Database Schema
Table: admin_audit_log
Column
Type
Nullable
Description
id
uuid (PK)
No

admin_id
uuid (FK → profiles.id)
No

action
text
No
e.g. kyc_approved, seller_suspended, dispute_resolved
target_type
text
No
e.g. seller, order, review, dispute
target_id
uuid
No
ID of the affected record
notes
text
Yes
Admin's notes or reason
metadata
jsonb
Yes
Any additional context
created_at
timestamptz
No


22.4 DDD Structure
src/
  presentation/
    admin/
      page.tsx                      ← Admin dashboard
      users/page.tsx
      sellers/
        page.tsx
        kyc-queue/page.tsx
      orders/page.tsx
      disputes/
        page.tsx
        [id]/page.tsx
      reviews/page.tsx
      collections/page.tsx
      analytics/page.tsx
      team/page.tsx

23. AI Integration Rules & Skills
Tinted uses the Claude API (claude-sonnet-4-20250514) for specific, well-defined tasks. This section defines the exact rules for how AI is used, what it cannot do, and how to build AI-powered features correctly.

23.1 AI Features Overview
Feature
Domain
Gift Quiz interpretation
Domain 8 — converts quiz answers to a structured search query
Search query enhancement
Domain 7 — understands natural language search ("something for my sister's wedding")
Review sentiment analysis
Domain 14 — classifies review text as positive/neutral/negative for analytics
Review moderation
Domain 14 — screens new reviews for hate speech, profanity, personal info
Custom order assist
Domain 10 — helps buyers write better custom order request descriptions
Search log analysis
Domain 7 — weekly batch: finds zero-result queries that signal unmet demand
Platform analytics insights
Domain 19 — seller dashboard: generates one plain-English insight per week ("Your Friday sales are 3× your Monday sales")

23.2 Global AI Rules (Apply to All Features)
Model
Model: claude-sonnet-4-20250514
Max tokens: 1024 for all structured output tasks
             2048 for conversational/assist tasks
Temperature: 0 for structured output (JSON)
             0.7 for conversational assist

What AI Can Do
	•	Interpret structured input and return structured JSON output
	•	Classify text (sentiment, moderation category)
	•	Generate short, factual summaries (analytics insights, search explanations)
	•	Improve user-submitted text (custom order description assist)
	•	Suggest search queries based on natural language input

What AI Cannot Do
	•	Make business decisions (accept/reject returns, suspend sellers, approve KYC)
	•	Access user personal data beyond what is explicitly passed in the prompt
	•	Generate product descriptions on behalf of sellers without seller review
	•	Send communications directly to users
	•	Process payments or touch financial data
	•	Access the database directly — it only receives data passed by the application layer

Security Rules
	•	No user-submitted text is passed raw to the AI. It is always sanitised and stripped of HTML/scripts first.
	•	AI output is always validated against a schema before being used. Malformed JSON is rejected.
	•	AI is never the sole decision-maker for anything that affects a user's account, money, or content visibility.
	•	All AI calls are logged with input, output, and timestamp for audit purposes.

23.3 AI Skill: Gift Quiz
SYSTEM PROMPT:
You are Tinted's gift recommendation engine. Tinted is an Indian handmade 
marketplace. Your job is to interpret a user's quiz answers and return a 
precise JSON search query.
 
ALWAYS return only valid JSON. No markdown. No explanation outside the JSON.
Use only categories and occasion tags from the provided list.
 
RETURN FORMAT:
{
  "occasion_tags": string[],    // from: Birthday|Anniversary|Wedding|etc.
  "category": string | null,    // from fixed category list
  "min_price": number,          // in INR
  "max_price": number,          // in INR, use 99999 for no max
  "quality_tags": string[],     // e.g. ["personalised", "eco-friendly"]
  "sort_by": "trending" | "rating" | "newest",
  "explanation": string         // 1 sentence, starts with "We're showing you"
}

23.4 AI Skill: Review Moderation
SYSTEM PROMPT:
You are a content moderator for Tinted, an Indian marketplace.
Classify the review text below. Return only valid JSON.
 
RETURN FORMAT:
{
  "status": "approved" | "flagged" | "held_for_review",
  "reason": string | null,    // if flagged: brief reason
  "flags": string[]           // e.g. ["hate_speech", "personal_info", "profanity"]
}
 
Rules:
- "approved": clean, genuine review
- "flagged": contains hate speech, profanity, personal information (phone/email), 
             threats, or is clearly fake (all caps, repetitive, no content)
- "held_for_review": borderline — send to admin queue
Never share the reason with the buyer. It is for internal use only.

23.5 AI Skill: Analytics Insight
SYSTEM PROMPT:
You are a business advisor for a small artisan seller on Tinted marketplace.
Given the seller's weekly analytics data, write ONE actionable insight in 
plain English. Max 2 sentences. Be specific with numbers. Be encouraging 
but honest.
 
INPUT: JSON of key metrics for the week
OUTPUT: One plain-English insight string (not JSON)
 
Example output:
"Your Friday revenue was ₹4,200 — 3× your Monday figure. 
 Consider adding new listings mid-week to capture weekend shoppers."
 
Never reveal internal data about other sellers.
Never make promises about future performance.

23.6 AI Skill: Custom Order Assist
SYSTEM PROMPT:
You are helping a buyer on Tinted write a clear custom order request.
Improve their draft description to be clearer, more specific, and actionable 
for artisan sellers. Keep their intent. Do not add fake details.
Max 300 words. Return only the improved description as plain text.

24. DDD Architecture — Full Reference
This section is the canonical reference for how code is organised in the Tinted codebase. Every developer must follow this structure.

24.1 Core Principles
	•	Domain is king: The domain layer has zero dependencies on frameworks, databases, or external services. It is pure TypeScript.
	•	Dependencies point inward: infrastructure imports from domain. application imports from domain and infrastructure. presentation imports from application.
	•	One use case per file: Each use case (PlaceOrder, SubmitReview, etc.) is a single function in its own file. No use case files longer than 100 lines.
	•	No database queries in presentation: Pages and components never directly query Supabase. They call use cases.
	•	Types come from domain entities: No duplicate type definitions. All types live in domain/[domain]/entities/

24.2 Complete Folder Structure
src/
├── domain/
│   ├── auth/
│   ├── products/
│   ├── orders/
│   ├── cart/
│   ├── payments/
│   ├── chat/
│   ├── reviews/
│   ├── notifications/
│   ├── wishlist/
│   ├── collections/
│   ├── analytics/
│   ├── seller-profile/
│   ├── seller-onboarding/
│   ├── corporate-gifting/
│   ├── discovery/
│   ├── gift-quiz/
│   └── shared/
│       ├── value-objects/
│       │   ├── Money.ts
│       │   ├── Email.ts
│       │   └── UUID.ts
│       └── errors/
│           ├── DomainError.ts
│           └── ValidationError.ts
├── infrastructure/
│   ├── supabase/
│   │   └── client.ts         ← Singleton Supabase client
│   ├── auth/
│   ├── products/
│   ├── orders/
│   ├── cart/
│   ├── payments/
│   │   └── razorpay/
│   ├── chat/
│   ├── reviews/
│   ├── notifications/
│   │   ├── email/            ← Resend integration
│   │   └── push/
│   ├── storage/
│   │   └── SupabaseStorage.ts
│   └── ai/
│       └── ClaudeClient.ts   ← Claude API wrapper
├── application/
│   ├── auth/use-cases/
│   ├── products/use-cases/
│   ├── orders/use-cases/
│   ├── cart/use-cases/
│   ├── payments/use-cases/
│   ├── chat/use-cases/
│   ├── reviews/use-cases/
│   ├── notifications/use-cases/
│   ├── analytics/use-cases/
│   └── gift-quiz/use-cases/
├── presentation/
│   ├── (public)/             ← SSR pages (SEO-critical)
│   │   ├── page.tsx          ← Home feed
│   │   ├── products/[id]/
│   │   ├── shop/[slug]/
│   │   ├── search/
│   │   ├── browse/
│   │   ├── corporate/
│   │   └── giftlist/[token]/
│   ├── (auth)/               ← Auth-required pages
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── wishlist/
│   │   ├── messages/
│   │   ├── quiz/
│   │   └── account/
│   ├── dashboard/            ← Seller-only pages
│   │   ├── page.tsx          ← Analytics home
│   │   ├── products/
│   │   ├── orders/
│   │   ├── custom-requests/
│   │   ├── bulk-requests/
│   │   ├── reviews/
│   │   ├── payouts/
│   │   ├── catalog/
│   │   └── settings/
│   ├── admin/                ← Admin-only pages
│   │   ├── page.tsx          ← Admin dashboard
│   │   ├── users/
│   │   ├── sellers/
│   │   ├── orders/
│   │   ├── disputes/
│   │   ├── reviews/
│   │   ├── collections/
│   │   └── team/
│   ├── api/                  ← Next.js API routes
│   │   ├── auth/
│   │   ├── payments/
│   │   ├── webhooks/
│   │   └── ai/
│   └── components/           ← Shared UI components
│       ├── ui/               ← shadcn/ui components
│       ├── layout/
│       │   ├── Navbar.tsx
│       │   ├── Footer.tsx
│       │   └── Sidebar.tsx
│       ├── product/
│       │   ├── ProductCard.tsx
│       │   └── ProductGrid.tsx
│       └── common/
│           ├── LoadingSpinner.tsx
│           └── ErrorBoundary.tsx

24.3 Entity Type Examples
// domain/products/entities/Product.ts
export type ProductType = 'direct' | 'custom' | 'made_to_order';
export type StockStatus = 'in_stock' | 'out_of_stock' | 'made_to_order';
 
export interface Product {
  id: string;
  sellerId: string;
  title: string;
  description: string | null;
  productType: ProductType;
  category: string;
  occasionTags: string[];
  price: number;              // in INR
  discountedPrice: number | null;
  shippingCost: number;
  minOrderQty: number;
  stockStatus: StockStatus;
  images: string[];
  videoUrl: string | null;
  thumbnailUrl: string;
  deliveryEstimate: string | null;
  giftWrapAvailable: boolean;
  giftWrapPrice: number | null;
  isPublished: boolean;
  viewsCount: number;
  avgRating: number | null;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

24.4 Use Case Pattern
// application/orders/use-cases/PlaceDirectOrder.ts
import { IOrderRepository } from '../../domain/orders/repositories/IOrderRepository';
import { ICartRepository } from '../../domain/cart/repositories/ICartRepository';
import { IPaymentRepository } from '../../domain/payments/repositories/IPaymentRepository';
import { Order } from '../../domain/orders/entities/Order';
import { OrderFulfillmentService } from '../../domain/orders/services/OrderFulfillmentService';
 
interface PlaceDirectOrderInput {
  buyerId: string;
  checkoutSessionId: string;
  cartItems: CartItem[];
  addressId: string;
  paymentId: string;
}
 
export async function placeDirectOrder(
  input: PlaceDirectOrderInput,
  deps: {
    orderRepo: IOrderRepository;
    cartRepo: ICartRepository;
    paymentRepo: IPaymentRepository;
  }
): Promise<Order[]> {
  // 1. Group cart items by seller
  const groups = OrderFulfillmentService.groupBySeller(input.cartItems);
  
  // 2. Create one order per seller group (in transaction)
  const orders = await deps.orderRepo.createMany(
    groups.map(group => ({
      buyerId: input.buyerId,
      sellerId: group.sellerId,
      items: group.items,
      addressId: input.addressId,
      checkoutSessionId: input.checkoutSessionId,
      status: 'paid',
    }))
  );
  
  // 3. Clear cart
  await deps.cartRepo.clearByBuyerId(input.buyerId);
  
  return orders;
}

25. Complete Database Schema Summary
All tables in the Tinted PostgreSQL database (Supabase). This is the master reference. All tables use UUID primary keys and timestamptz for timestamps.

Table Name
Domain
Purpose
profiles
Auth
Base user record for all roles
seller_profiles
Auth / Seller
Extended seller data, KYC, verification
corporate_profiles
Auth / Corporate
Extended corporate buyer data
admin_profiles
Auth / Admin
Admin accounts, 2FA, superadmin flag
products
Products
All product listings
product_variants
Products
Variant options (size, colour, etc.)
product_notify_me
Products
Out-of-stock notification requests
cart_items
Cart
Persisted cart items per buyer
addresses
Cart / Orders
Saved delivery addresses
orders
Orders
All order types with status lifecycle
custom_order_requests
Orders
Buyer-broadcast custom order requests
bulk_enquiries
Orders
Buyer-broadcast bulk/corporate enquiries
payments
Payments
Razorpay payment records
payouts
Payouts
Seller payout records and status
chats
Chat
Chat thread metadata
messages
Chat
Individual messages in a thread
product_reviews
Reviews
Product-level reviews from buyers
vendor_reviews
Reviews
Seller-level reviews from buyers
notifications
Notifications
In-app notification history
wishlists
Wishlist
Named wishlist collections per buyer
wishlist_items
Wishlist
Products in each wishlist
collections
Collections
Admin and seller curated collections
collection_products
Collections
Products within each collection
return_requests
Returns
Return/refund requests from buyers
disputes
Disputes
Escalated disputes for admin arbitration
admin_audit_log
Admin
Every admin action logged
search_logs
Discovery
Search queries and result counts

