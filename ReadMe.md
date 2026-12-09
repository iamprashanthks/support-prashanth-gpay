We will build **Prashanth's Creator Support Website** as a production-ready, secure full-stack application on **Vercel + Supabase** while preserving your exact white-themed Tailwind UI, Inter/Plus Jakarta Sans typography, rounded cards, and amber accents.

Note: You mentioned *"I am providing you with my existing HTML file"*, which wasn't attached to this message—I have inspected the static white-themed creator support design we established earlier (featuring the `Support Prashanth` header, `PK` monogram, `Easy Resume AI` and `AstroAnimate` badges, and the ₹50–₹1,000 preset grid). If you have custom CSS tweaks from your local HTML file, you can drop them straight into `public/styles.css` or `index.html`.

Below is the complete, structured engineering delivery across **Stages 1 through 6**.

---

## STAGE 1 — Existing Code Inspection & Architecture Blueprint

### 1. Inspection of Existing Implementation

* **What is Retained (Visual & UX Core):**
* **Design System:** Clean white surface (`#FFFFFF`) over warm slate (`#F8FAFC`), crisp `1px` borders (`#E2E8F0`), `Plus Jakarta Sans` headings, `Inter` body text, and warm `Amber` (`#F59E0B` / `#D97706`) primary CTAs.
* **Card Hierarchy:** Centered single-column max-width layout (`max-w-xl` / `max-w-2xl`) with soft shadows (`shadow-sm`), rounded-2xl cards, preset pill grid (`5` presets + custom input), and optional supporter name + message inputs.


* **What Must Be Replaced / Upgraded for Production:**
* **Client-Side P2P QR Generation (`upi://pay?pa=...`):** A static/client-generated `upi://` URI cannot notify your server when a payment succeeds, cannot accept international USD cards, and allows users to spoof confirmation.
* **Navbar & Header:** Replace the coffee emoji with your circular profile photo, move `"Direct UPI • 0% Platform Fee"` to the footer (reworded accurately so we do not claim zero gateway transaction fees), and add the `"My Supporters ❤️"` navigation button.
* **Multi-Page / Route Architecture:** Split into clean static routes served by Vercel (`/` homepage, `/supporters.html` public leaderboard, `/privacy.html`, `/terms.html`, `/refunds.html`) backed by `/api/*` serverless functions.



### 2. Final Production Folder Structure

```text
prashanth-creator-support/
├── public/
│   ├── assets/
│   │   ├── profile.jpg              # [PLACEHOLDER: Your circular profile photo]
│   │   └── banner.jpg               # [PLACEHOLDER: Your creator banner image]
│   ├── js/
│   │   ├── config.js                # Central configuration (projects, presets, copy)
│   │   ├── app.js                   # Homepage currency toggle, validation, checkout & polling
│   │   └── leaderboard.js           # Public leaderboard renderer
│   ├── index.html                   # Main creator support page
│   ├── supporters.html              # Public Supporters Leaderboard page
│   ├── privacy.html                 # Privacy Policy
│   ├── terms.html                   # Terms of Use
│   └── refunds.html                 # Contribution & Refund Policy
├── api/
│   ├── create-order.js              # Validates input, fetches FX rate, creates Razorpay order
│   ├── verify-payment.js            # Verifies Razorpay Checkout signature & fetches live status
│   ├── webhook-razorpay.js          # Signed webhook handler (idempotent source of truth)
│   ├── order-status.js              # Safe polling endpoint for pending UPI/card payments
│   └── leaderboard.js               # Public read-only endpoint querying safe leaderboard view
├── supabase/
│   └── schema.sql                   # Tables, indexes, views, and strict RLS policies
├── .env.example                     # Environment variable template (no secrets)
├── package.json                     # Dependencies (razorpay, @supabase/supabase-js)
└── vercel.json                      # Clean routes & security headers

```

---

## STAGE 4 (GATEWAY EVALUATION & COMPLIANCE) — Read Before Enabling Live Payments

Before looking at the code, here is the **Compliance & Gateway Evaluation** for an **Indian individual developer** accepting **voluntary creator contributions** in **INR and USD**:

| Evaluation Criterion | Razorpay (Recommended) | Cashfree Payments | Polar.sh / Dodo Payments (MoR) |
| --- | --- | --- | --- |
| **Individual Onboarding (India)** | **Yes.** Supports Individual / Unregistered Sole Proprietor accounts with PAN, Aadhaar, and Indian Savings/Current Bank Account. | **Yes.** Supports Individual accounts with PAN + Bank verification, though website review is stricter for non-registered entities. | **Dodo Payments** supports Indian individuals; **Polar.sh** requires Stripe Connect (limited for Indian individuals). |
| **Voluntary Contributions Policy** | **Permitted** under Individual / Creator / Digital Content categories when clearly disclosed as *"Voluntary Creator Support (no goods/services/equity/tax-deductible 80G benefit)"*. | **Permitted**, but requires explicit non-charitable disclosure (must not use NGO/80G charity terminology). | Designed for SaaS/digital products; voluntary tips work best as "$0+ digital support" products. |
| **INR UPI + Dynamic QR** | **Yes.** Native UPI Intent, UPI Collect, and official Razorpay Dynamic UPI QR inside Checkout (with real-time webhooks). | **Yes.** Native UPI + Dynamic QR with webhooks. | Limited Indian UPI support compared to Razorpay/Cashfree. |
| **International Cards (USD)** | **Supported after activation.** Requires enabling *International Payments* on your Razorpay dashboard (typically requires a live website with Privacy, Terms, Refund policy, and occasional bank/KYC review). | **Supported after activation.** Requires separate international card enablement and live policy URLs. | Built-in global USD cards by default (acts as Merchant of Record). |
| **Settlement Currency** | **INR** (USD payments are automatically converted by Razorpay and settled in INR to your Indian bank account). | **INR** (USD settled in INR). | USD wire / Wise / local payout. |
| **Standard Fees (India)** | ~**2%** + GST on domestic INR UPI/cards; ~**3%** + GST on international cards. *(Zero-fee UPI depends on prevailing NPCI/gateway merchant slab).* | ~**1.95%–2%** + GST domestic; ~**3%+** international. | ~4%–5% + $0.40 per transaction (includes global tax compliance). |

### Critical Legal & Compliance Safeguards Built Into This App

1. **Not an 80G Charity:** Your site explicitly states that contributions are **voluntary personal support to an independent developer**—not tax-deductible charitable donations.
2. **Graceful USD Gating (`ENABLE_USD_PAYMENTS` flag):** International card acceptance on Indian Razorpay accounts requires explicit dashboard approval after you deploy your live Vercel URL with legal pages. Until Razorpay approves international cards on your account, set `ENABLE_USD_PAYMENTS=false` in `.env`—the UI will cleanly inform international visitors if USD checkout is temporarily awaiting gateway activation rather than throwing a cryptic gateway error.
3. **Strict Separation of Commercial Products vs. Voluntary Support:** `contributions` and `product_orders` live in separate tables with separate order prefixes (`SUP_` vs `PRD_`). Product purchases are never mixed into the voluntary supporter leaderboard.

---

## STAGE 3 — Supabase PostgreSQL Schema & Security (`supabase/schema.sql`)

Run this SQL inside your **Supabase SQL Editor** (Project → SQL Editor → New Query).

```sql
-- ============================================================================
-- PRASHANTH'S CREATOR SUPPORT PLATFORM - SUPABASE POSTGRESQL SCHEMA
-- ============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. SUPPORTERS TABLE
-- Aggregates repeat contributions reliably via normalized supporter_key
CREATE TABLE IF NOT EXISTS public.supporters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supporter_key TEXT UNIQUE NOT NULL, -- Normalized identifier (e.g. lower(trim(name)) or email hash if added later)
    display_name TEXT NOT NULL DEFAULT 'Anonymous Supporter',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. VOLUNTARY CONTRIBUTIONS TABLE
CREATE TABLE IF NOT EXISTS public.contributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supporter_id UUID REFERENCES public.supporters(id) ON DELETE SET NULL,
    supporter_display_name TEXT NOT NULL DEFAULT 'Anonymous Supporter',
    supporter_message TEXT,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
    normalized_amount_inr NUMERIC(12, 2) NOT NULL CHECK (normalized_amount_inr > 0),
    exchange_rate NUMERIC(12, 6) NOT NULL DEFAULT 1.000000,
    gateway TEXT NOT NULL DEFAULT 'razorpay',
    gateway_order_id TEXT UNIQUE NOT NULL,
    gateway_payment_id TEXT UNIQUE,
    payment_status TEXT NOT NULL DEFAULT 'created'
        CHECK (payment_status IN ('created', 'pending', 'verified', 'failed', 'cancelled', 'refunded')),
    failure_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    verified_at TIMESTAMPTZ
);

-- 3. DIGITAL PRODUCTS CATALOG (Future-Ready)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    product_name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. COMMERCIAL PRODUCT ORDERS (Strictly separated from voluntary leaderboard)
CREATE TABLE IF NOT EXISTS public.product_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_email TEXT,
    customer_name TEXT,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
    gateway TEXT NOT NULL DEFAULT 'razorpay',
    gateway_order_id TEXT UNIQUE NOT NULL,
    gateway_payment_id TEXT UNIQUE,
    payment_status TEXT NOT NULL DEFAULT 'created'
        CHECK (payment_status IN ('created', 'pending', 'verified', 'failed', 'cancelled', 'refunded')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    verified_at TIMESTAMPTZ
);

-- 5. WEBHOOK IDEMPOTENCY LOG
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway TEXT NOT NULL,
    event_id TEXT UNIQUE NOT NULL,
    event_type TEXT NOT NULL,
    gateway_order_id TEXT,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_contributions_status ON public.contributions(payment_status);
CREATE INDEX IF NOT EXISTS idx_contributions_supporter ON public.contributions(supporter_id);
CREATE INDEX IF NOT EXISTS idx_contributions_verified_at ON public.contributions(verified_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_events_event_id ON public.payment_webhook_events(event_id);

-- ============================================================================
-- PUBLIC SAFE LEADERBOARD VIEW
-- Exposes ONLY verified voluntary contributions & safe public columns.
-- Never exposes gateway_order_id, gateway_payment_id, emails, or internal keys.
-- ============================================================================
CREATE OR REPLACE VIEW public.public_supporters_leaderboard AS
WITH verified_only AS (
    SELECT
        COALESCE(s.id, c.id) AS group_id,
        CASE
            WHEN NULLIF(TRIM(c.supporter_display_name), '') IS NULL THEN 'Anonymous Supporter'
            ELSE TRIM(c.supporter_display_name)
        END AS display_name,
        c.amount,
        c.currency,
        c.normalized_amount_inr,
        c.supporter_message,
        c.verified_at
    FROM public.contributions c
    LEFT JOIN public.supporters s ON c.supporter_id = s.id
    WHERE c.payment_status = 'verified'
),
aggregated AS (
    SELECT
        group_id,
        MAX(display_name) AS display_name,
        SUM(normalized_amount_inr) AS total_inr_equivalent,
        COUNT(*) AS contribution_count,
        MAX(verified_at) AS last_supported_at,
        -- Show original amount/currency if single contribution or single currency
        CASE WHEN COUNT(DISTINCT currency) = 1 THEN MAX(currency) ELSE 'INR' END AS primary_currency,
        CASE WHEN COUNT(DISTINCT currency) = 1 THEN SUM(amount) ELSE SUM(normalized_amount_inr) END AS primary_amount,
        (ARRAY_AGG(supporter_message ORDER BY verified_at DESC) FILTER (WHERE supporter_message IS NOT NULL AND TRIM(supporter_message) <> ''))[1] AS latest_message
    FROM verified_only
    GROUP BY group_id
)
SELECT
    ROW_NUMBER() OVER (ORDER BY total_inr_equivalent DESC, last_supported_at ASC) AS rank,
    display_name,
    primary_amount,
    primary_currency,
    total_inr_equivalent,
    contribution_count,
    latest_message,
    last_supported_at
FROM aggregated
ORDER BY rank ASC
LIMIT 100;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.supporters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

-- Deny all direct anonymous/public access to base tables.
-- All writes and sensitive reads happen exclusively via Vercel Serverless Functions
-- using SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS safely on the server).
CREATE POLICY "Deny public read on supporters" ON public.supporters FOR SELECT USING (false);
CREATE POLICY "Deny public read on contributions" ON public.contributions FOR SELECT USING (false);
CREATE POLICY "Deny public read on product_orders" ON public.product_orders FOR SELECT USING (false);
CREATE POLICY "Deny public read on webhook_events" ON public.payment_webhook_events FOR SELECT USING (false);

-- Allow public read of active catalog products only
CREATE POLICY "Allow public read active products" ON public.products
    FOR SELECT USING (active = true);

-- Grant SELECT on the safe leaderboard view to anon/authenticated roles
GRANT SELECT ON public.public_supporters_leaderboard TO anon, authenticated;

```

---

## STAGE 2 — Frontend Source Code (Preserving Your Exact White & Amber UI)

### 1. Central Configuration (`public/js/config.js`)

Update your profile image, banner image, project links, and preset amounts in this single file:

```javascript
// public/js/config.js
window.CREATOR_CONFIG = {
  creator: {
    name: "Prashanth K.S",
    navTitle: "Support Prashanth",
    tagline: "Building Free Tools. Powered by Your Support.",
    // Replace these placeholders with your actual image paths in /public/assets/
    profileImage: "/assets/profile.jpg",
    bannerImage: "/assets/banner.jpg",
    bio: [
      "Hey, I'm Prashanth! I'm an independent developer building useful online tools that everyone can access for free.",
      "Every project takes time, effort, and resources to build and maintain. Your support helps me cover AI API costs, hosting expenses, develop new features, and keep these tools free for everyone.",
      "If something I've built has helped you, consider supporting my journey. Every little contribution makes a difference."
    ]
  },

  // Easy-to-configure clickable project badges (use actual URLs when ready)
  projects: [
    {
      name: "Easy Resume AI",
      url: "https://easyresume-ai.vercel.app/", // Confirmed live URL; update if changed
      badgeIcon: "📄"
    },
    {
      name: "AstroAnimate",
      url: "#PLACEHOLDER_ASTROANIMATE_URL", // Replace with your actual AstroAnimate URL
      badgeIcon: "✨"
    }
    // Add future tools here:
    // { name: "Your Next Tool", url: "https://...", badgeIcon: "🚀" }
  ],

  currencies: {
    INR: {
      symbol: "₹",
      code: "INR",
      presets: [50, 100, 250, 500, 1000],
      defaultAmount: 100,
      min: 10,
      max: 100000,
      placeholder: "Enter custom amount (₹10 – ₹1,00,000)"
    },
    USD: {
      symbol: "$",
      code: "USD",
      presets: [1, 2, 5, 10, 20],
      defaultAmount: 5,
      min: 1,
      max: 1000,
      placeholder: "Enter custom amount ($1 – $1,000)"
    }
  },

  defaultCurrency: "INR",

  footer: {
    copyright: "Built with ❤️ by Prashanth K.S",
    subtext: "Supporting independent development and free tools.",
    platformDisclosure: "Direct support • No creator-platform commission"
  }
};

```

### 2. Main Creator Support Page (`public/index.html`)

Preserves your exact white-themed card layout, `Plus Jakarta Sans` + `Inter` fonts, warm slate canvas, and amber CTA buttons, upgraded with the navbar changes, banner image, currency switcher, Razorpay Checkout integration, and verified Payment Success / Pending / Failure modals.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Support Prashanth K.S — Building Free Tools. Powered by Your Support.</title>
  <meta name="description" content="Voluntarily support Prashanth K.S, an independent developer building free online tools like Easy Resume AI and AstroAnimate." />

  <!-- Typography: Inter & Plus Jakarta Sans -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />

  <!-- Tailwind CSS -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'sans-serif'],
            display: ['Plus Jakarta Sans', 'sans-serif'],
          }
        }
      }
    };
  </script>

  <!-- Official Razorpay Checkout SDK -->
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>

  <style>
    body {
      background-color: #f8fafc;
      color: #0f172a;
      -webkit-font-smoothing: antialiased;
    }
    .font-heading {
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    @keyframes popIn {
      0% { opacity: 0; transform: scale(0.94) translateY(8px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }
    .modal-animate {
      animation: popIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    @keyframes checkPulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.08); }
    }
    .animate-check {
      animation: checkPulse 1.8s ease-in-out infinite;
    }
  </style>
</head>
<body class="min-h-screen flex flex-col justify-between selection:bg-amber-100 selection:text-amber-900">

  <!-- ===================================================================== -->
  <!-- 1. NAVIGATION BAR                                                     -->
  <!-- ===================================================================== -->
  <header class="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
    <div class="max-w-2xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
      <!-- Left: Circular Profile Photo + Branding -->
      <a href="/" class="flex items-center gap-3 min-w-0 group">
        <div class="w-9 h-9 rounded-full overflow-hidden border border-slate-200 bg-amber-50 flex-shrink-0 shadow-xs">
          <img
            id="navProfileImg"
            src="/assets/profile.jpg"
            alt="Prashanth K.S"
            class="w-full h-full object-cover"
            onerror="this.style.display='none'; document.getElementById('navFallbackAvatar').classList.remove('hidden');"
          />
          <div id="navFallbackAvatar" class="hidden w-full h-full flex items-center justify-center bg-amber-500 text-white font-heading font-bold text-xs">
            PK
          </div>
        </div>
        <span id="navBrandTitle" class="font-heading font-bold text-slate-900 text-base sm:text-lg tracking-tight truncate group-hover:text-amber-600 transition-colors">
          Support Prashanth
        </span>
      </a>

      <!-- Right: My Supporters Leaderboard Button -->
      <a
        href="/supporters.html"
        class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 hover:bg-amber-100 hover:border-amber-300 transition-all flex-shrink-0 shadow-2xs"
      >
        <span>My Supporters</span>
        <span aria-hidden="true">❤️</span>
      </a>
    </div>
  </header>

  <!-- ===================================================================== -->
  <!-- 2. MAIN CONTENT CONTAINER                                             -->
  <!-- ===================================================================== -->
  <main class="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">

    <!-- Philosophy Banner Pill -->
    <div class="text-center">
      <span class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-600 shadow-2xs">
        <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
        <span id="philosophyTagline">Building Free Tools. Powered by Your Support.</span>
      </span>
    </div>

    <!-- =================================================================== -->
    <!-- CREATOR PROFILE CARD                                                -->
    <!-- =================================================================== -->
    <section class="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      <!-- Banner Image Area -->
      <div class="relative h-32 sm:h-44 w-full bg-gradient-to-r from-amber-100 via-orange-50 to-amber-100 overflow-hidden">
        <img
          id="creatorBannerImg"
          src="/assets/banner.jpg"
          alt="Prashanth K.S Creator Banner"
          class="w-full h-full object-cover"
          onerror="this.style.display='none';"
        />
      </div>

      <!-- Profile Details -->
      <div class="px-5 sm:px-8 pb-6 sm:pb-8">
        <!-- Overlapping Circular Avatar -->
        <div class="relative -mt-12 sm:-mt-14 mb-4 flex items-end justify-between">
          <div class="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-white shadow-md border border-slate-100">
            <div class="w-full h-full rounded-full overflow-hidden bg-amber-50 flex items-center justify-center">
              <img
                id="cardProfileImg"
                src="/assets/profile.jpg"
                alt="Prashanth K.S"
                class="w-full h-full object-cover"
                onerror="this.style.display='none'; document.getElementById('cardFallbackAvatar').classList.remove('hidden');"
              />
              <div id="cardFallbackAvatar" class="hidden w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-400 to-amber-600 text-white font-heading font-extrabold text-2xl sm:text-3xl">
                PK
              </div>
            </div>
          </div>

          <span class="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            100% Voluntary Support
          </span>
        </div>

        <!-- Creator Name -->
        <h1 id="creatorName" class="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
          Prashanth K.S
        </h1>
        <p class="text-xs sm:text-sm font-medium text-amber-700 mt-0.5">
          Independent Developer &bull; Free Web Tools &amp; Open Resources
        </p>

        <!-- Creator Description -->
        <div id="creatorBio" class="mt-4 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-600">
          <p>Hey, I'm Prashanth! I'm an independent developer building useful online tools that everyone can access for free.</p>
          <p>Every project takes time, effort, and resources to build and maintain. Your support helps me cover AI API costs, hosting expenses, develop new features, and keep these tools free for everyone.</p>
          <p>If something I've built has helped you, consider supporting my journey. Every little contribution makes a difference.</p>
        </div>

        <!-- Clickable Project Badges -->
        <div class="mt-5 pt-4 border-t border-slate-100">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
            Free Projects Built &amp; Maintained
          </p>
          <div id="projectBadgesContainer" class="flex flex-wrap gap-2">
            <!-- Populated dynamically from config.js -->
          </div>
        </div>
      </div>
    </section>

    <!-- =================================================================== -->
    <!-- CONTRIBUTION CARD                                                   -->
    <!-- =================================================================== -->
    <section class="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h2 class="font-heading font-bold text-lg sm:text-xl text-slate-900">
            Support My Work
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-0.5">
            Choose an amount to help keep my tools free for everyone.
          </p>
        </div>

        <!-- INR / USD Currency Toggle -->
        <div class="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70 self-start sm:self-auto" role="group" aria-label="Select Currency">
          <button
            type="button"
            id="btnCurrencyINR"
            onclick="setCurrency('INR')"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all bg-white text-slate-900 shadow-xs"
          >
            🇮🇳 INR (₹)
          </button>
          <button
            type="button"
            id="btnCurrencyUSD"
            onclick="setCurrency('USD')"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all text-slate-600 hover:text-slate-900"
          >
            🌎 USD ($)
          </button>
        </div>
      </div>

      <!-- USD Gateway Status Notice (Shown dynamically if USD international cards are not yet active) -->
      <div id="usdNoticeBanner" class="hidden mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
        <strong>International Cards (USD):</strong> International card acceptance is currently awaiting merchant bank activation. You can switch to <strong>INR (₹)</strong> for instant UPI &amp; domestic card support.
      </div>

      <!-- Contribution Form -->
      <form id="supportForm" novalidate class="space-y-5">
        <!-- Preset Amount Grid -->
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
            Select Contribution Amount (<span id="activeCurrencyLabel">INR</span>)
          </label>
          <div id="presetGrid" class="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
            <!-- Populated dynamically by app.js -->
          </div>
        </div>

        <!-- Custom Amount Input -->
        <div>
          <label for="customAmountInput" class="sr-only">Custom Amount</label>
          <div class="relative">
            <span id="currencySymbolPrefix" class="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-500 font-semibold text-base pointer-events-none">
              ₹
            </span>
            <input
              type="number"
              id="customAmountInput"
              inputmode="decimal"
              step="any"
              placeholder="Enter custom amount"
              class="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/60 text-slate-900 font-medium text-sm sm:text-base focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
            />
          </div>
          <p id="amountErrorMsg" class="hidden mt-1.5 text-xs font-medium text-rose-600"></p>
        </div>

        <!-- Supporter Name & Message -->
        <div class="space-y-3 pt-1">
          <div>
            <label for="supporterName" class="block text-xs font-medium text-slate-600 mb-1">
              Your Name or Display Name <span class="text-slate-400">(optional — shown on leaderboard)</span>
            </label>
            <input
              type="text"
              id="supporterName"
              maxlength="60"
              placeholder="e.g., Rahul, Sarah, or leave blank for Anonymous Supporter"
              class="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
            />
          </div>

          <div>
            <label for="supporterMessage" class="block text-xs font-medium text-slate-600 mb-1">
              Words of Encouragement <span class="text-slate-400">(optional)</span>
            </label>
            <textarea
              id="supporterMessage"
              rows="3"
              maxlength="280"
              placeholder="Say something nice or mention which tool helped you..."
              class="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all resize-none"
            ></textarea>
          </div>
        </div>

        <!-- Checkout Method Note -->
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
          <div class="text-amber-600 mt-0.5 flex-shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <p id="checkoutMethodHint" class="text-xs text-slate-600 leading-relaxed">
            <strong>INR Checkout:</strong> Supports instant UPI QR scan (GPay, PhonePe, Paytm), UPI apps, NetBanking, and Indian Cards via verified payment gateway.
          </p>
        </div>

        <!-- Primary CTA Button -->
        <button
          type="submit"
          id="paySubmitBtn"
          class="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-heading font-bold text-base shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <span id="payBtnText">Support with ₹100</span>
          <svg id="payBtnSpinner" class="hidden w-5 h-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
        </button>

        <p class="text-[11px] text-center text-slate-400 leading-normal">
          Contributions are voluntary personal gifts to support independent software development and do not grant equity, commercial licenses, or tax-deductible charity receipts.
        </p>
      </form>
    </section>

  </main>

  <!-- ===================================================================== -->
  <!-- 3. FOOTER (Relocated Direct Support Badge & Legal Links)              -->
  <!-- ===================================================================== -->
  <footer class="bg-white border-t border-slate-200/80 mt-12">
    <div class="max-w-2xl mx-auto px-4 sm:px-6 py-8 text-center space-y-4">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
        <span class="text-emerald-600 font-bold">✓</span>
        <span id="footerPlatformBadge">Direct support &bull; No creator-platform commission</span>
      </div>

      <div class="space-y-1">
        <p id="footerMainText" class="text-sm font-semibold text-slate-800">
          Built with ❤️ by Prashanth K.S
        </p>
        <p id="footerSubText" class="text-xs text-slate-500">
          Supporting independent development and free tools.
        </p>
      </div>

      <nav class="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 pt-2">
        <a href="/" class="hover:text-slate-900 transition-colors">Home</a>
        <a href="/supporters.html" class="hover:text-slate-900 transition-colors">My Supporters</a>
        <a href="/privacy.html" class="hover:text-slate-900 transition-colors">Privacy Policy</a>
        <a href="/terms.html" class="hover:text-slate-900 transition-colors">Terms</a>
        <a href="/refunds.html" class="hover:text-slate-900 transition-colors">Refund &amp; Payment Info</a>
      </nav>
    </div>
  </footer>

  <!-- ===================================================================== -->
  <!-- 4. PAYMENT STATUS & VERIFIED SUCCESS MODAL                            -->
  <!-- ===================================================================== -->
  <div
    id="paymentModalOverlay"
    class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modalTitle"
  >
    <div class="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-xl border border-slate-100 modal-animate relative">
      <!-- Close Button -->
      <button
        type="button"
        onclick="closePaymentModal()"
        aria-label="Close modal"
        class="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
      >
        ✕
      </button>

      <!-- STATE A: VERIFIED SUCCESS -->
      <div id="modalStateSuccess" class="hidden text-center space-y-4">
        <div class="w-16 h-16 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center animate-check">
          <svg class="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div>
          <span class="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold uppercase tracking-wide mb-1.5">
            Payment Successful
          </span>
          <h3 id="modalTitle" class="font-heading font-extrabold text-xl sm:text-2xl text-slate-900">
            Thank You for Your Support! 💛
          </h3>
        </div>

        <!-- Receipt Summary Card -->
        <div class="bg-slate-50 rounded-xl p-4 border border-slate-200/80 text-left space-y-2 text-xs sm:text-sm">
          <div class="flex justify-between">
            <span class="text-slate-500">Contribution:</span>
            <span id="receiptAmount" class="font-bold text-slate-900">₹100</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500">Supporter:</span>
            <span id="receiptName" class="font-semibold text-slate-800">Anonymous Supporter</span>
          </div>
          <div id="receiptMessageRow" class="hidden pt-1.5 border-t border-slate-200/70">
            <span class="text-slate-500 block text-xs mb-0.5">Message:</span>
            <p id="receiptMessage" class="text-slate-700 italic text-xs"></p>
          </div>
          <div class="flex justify-between pt-1.5 border-t border-slate-200/70 text-xs">
            <span class="text-slate-500">Reference ID:</span>
            <span id="receiptRef" class="font-mono text-slate-700">—</span>
          </div>
          <div class="flex justify-between text-xs">
            <span class="text-slate-500">Date &amp; Time:</span>
            <span id="receiptDate" class="text-slate-700">—</span>
          </div>
        </div>

        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Your kindness means a lot! Your contribution has been successfully received through the payment gateway.
          Your support helps me continue building free tools, maintain existing projects, and create more useful resources for everyone.
          Thank you for being part of this journey!
        </p>

        <p class="text-xs font-semibold text-slate-800 pt-1">
          With gratitude,<br />Prashanth K.S ❤️
        </p>

        <div class="pt-2 flex flex-col sm:flex-row gap-2.5">
          <a
            href="/supporters.html"
            class="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm text-center transition-colors"
          >
            View Leaderboard 🏆
          </a>
          <button
            type="button"
            onclick="closePaymentModal()"
            class="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
          >
            Done
          </button>
        </div>
      </div>

      <!-- STATE B: PENDING VERIFICATION -->
      <div id="modalStatePending" class="hidden text-center space-y-4 py-2">
        <div class="w-14 h-14 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
          <svg class="w-7 h-7 text-amber-600 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
        </div>
        <h3 class="font-heading font-bold text-lg text-slate-900">
          Verifying Payment Status...
        </h3>
        <p id="pendingStatusText" class="text-xs sm:text-sm text-slate-600 leading-relaxed">
          We are confirming your transaction with the payment gateway. Please do not close this window yet.
        </p>
        <p class="text-xs font-mono text-slate-400" id="pendingOrderRef"></p>
      </div>

      <!-- STATE C: FAILED / CANCELLED / UNVERIFIED -->
      <div id="modalStateError" class="hidden text-center space-y-4 py-2">
        <div class="w-14 h-14 mx-auto rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center">
          <svg class="w-7 h-7 text-rose-600" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h3 id="errorModalHeading" class="font-heading font-bold text-lg text-slate-900">
          Payment Not Completed
        </h3>
        <p id="errorModalMessage" class="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Your payment was cancelled or could not be verified. No amount has been recorded.
        </p>
        <div class="pt-2 flex gap-2.5">
          <button
            type="button"
            onclick="closePaymentModal()"
            class="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Scripts -->
  <script src="/js/config.js"></script>
  <script src="/js/app.js"></script>
</body>
</html>

```

### 3. Frontend Payment & Validation Controller (`public/js/app.js`)

```javascript
// public/js/app.js
(function () {
  const cfg = window.CREATOR_CONFIG;
  let currentCurrency = cfg.defaultCurrency || "INR";
  let selectedAmount = cfg.currencies[currentCurrency].defaultAmount;
  let usdEnabled = false;
  let pollTimer = null;

  // DOM Elements
  const presetGrid = document.getElementById("presetGrid");
  const customInput = document.getElementById("customAmountInput");
  const amountError = document.getElementById("amountErrorMsg");
  const payBtn = document.getElementById("paySubmitBtn");
  const payBtnText = document.getElementById("payBtnText");
  const payBtnSpinner = document.getElementById("payBtnSpinner");
  const usdNoticeBanner = document.getElementById("usdNoticeBanner");

  // Initialize Page Content from config.js
  function initConfigUI() {
    document.getElementById("navBrandTitle").textContent = cfg.creator.navTitle;
    document.getElementById("philosophyTagline").textContent = cfg.creator.tagline;
    document.getElementById("creatorName").textContent = cfg.creator.name;

    // Bio paragraphs
    const bioEl = document.getElementById("creatorBio");
    bioEl.innerHTML = cfg.creator.bio.map((p) => `<p>${escapeHtml(p)}</p>`).join("");

    // Clickable Project Badges
    const badgesEl = document.getElementById("projectBadgesContainer");
    badgesEl.innerHTML = cfg.projects
      .map((proj) => {
        const isPlaceholder = !proj.url || proj.url.startsWith("#PLACEHOLDER");
        const href = isPlaceholder ? "javascript:void(0)" : proj.url;
        const targetAttrs = isPlaceholder
          ? `title="Project link coming soon"`
          : `target="_blank" rel="noopener noreferrer"`;
        return `
          <a
            href="${href}"
            ${targetAttrs}
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-800 border border-slate-200 hover:border-amber-300 transition-all"
          >
            <span>${escapeHtml(proj.badgeIcon || "🚀")}</span>
            <span>${escapeHtml(proj.name)}</span>
            ${!isPlaceholder ? `<span class="text-slate-400 text-[10px]">↗</span>` : ""}
          </a>
        `;
      })
      .join("");

    // Footer
    document.getElementById("footerMainText").textContent = cfg.footer.copyright;
    document.getElementById("footerSubText").textContent = cfg.footer.subtext;
    document.getElementById("footerPlatformBadge").textContent = cfg.footer.platformDisclosure;
  }

  // Format currency cleanly
  function formatMoney(amount, currency) {
    const num = Number(amount);
    if (isNaN(num)) return "";
    if (currency === "INR") {
      return "₹" + num.toLocaleString("en-IN", { maximumFractionDigits: 2 });
    }
    return "$" + num.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  // Switch between INR and USD
  window.setCurrency = function (currency) {
    if (!cfg.currencies[currency]) return;
    currentCurrency = currency;
    const cMeta = cfg.currencies[currency];
    selectedAmount = cMeta.defaultAmount;
    customInput.value = "";
    hideError();

    // Update toggle buttons
    const btnINR = document.getElementById("btnCurrencyINR");
    const btnUSD = document.getElementById("btnCurrencyUSD");
    if (currency === "INR") {
      btnINR.className = "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all bg-white text-slate-900 shadow-xs";
      btnUSD.className = "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all text-slate-600 hover:text-slate-900";
      usdNoticeBanner.classList.add("hidden");
      document.getElementById("checkoutMethodHint").innerHTML =
        "<strong>INR Checkout:</strong> Supports instant UPI QR scan (GPay, PhonePe, Paytm), UPI apps, NetBanking, and Indian Cards via verified payment gateway.";
    } else {
      btnUSD.className = "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all bg-white text-slate-900 shadow-xs";
      btnINR.className = "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all text-slate-600 hover:text-slate-900";
      if (!usdEnabled) {
        usdNoticeBanner.classList.remove("hidden");
      }
      document.getElementById("checkoutMethodHint").innerHTML =
        "<strong>USD International Checkout:</strong> Processed via international Visa / Mastercard / Amex through our approved payment gateway.";
    }

    document.getElementById("activeCurrencyLabel").textContent = currency;
    document.getElementById("currencySymbolPrefix").textContent = cMeta.symbol;
    customInput.placeholder = cMeta.placeholder;

    renderPresets();
    updateCTA();
  };

  function renderPresets() {
    const cMeta = cfg.currencies[currentCurrency];
    presetGrid.innerHTML = cMeta.presets
      .map((amt) => {
        const active = selectedAmount === amt && customInput.value === "";
        return `
          <button
            type="button"
            onclick="selectPreset(${amt})"
            class="py-2.5 px-2 rounded-xl font-heading font-bold text-sm border transition-all ${
              active
                ? "bg-amber-50 border-amber-500 text-amber-800 ring-2 ring-amber-500/20"
                : "bg-white border-slate-200 text-slate-700 hover:border-amber-300 hover:bg-amber-50/40"
            }"
          >
            ${formatMoney(amt, currentCurrency)}
          </button>
        `;
      })
      .join("");
  }

  window.selectPreset = function (amt) {
    selectedAmount = amt;
    customInput.value = "";
    hideError();
    renderPresets();
    updateCTA();
  };

  customInput.addEventListener("input", () => {
    const raw = customInput.value.trim();
    if (raw === "") {
      selectedAmount = cfg.currencies[currentCurrency].defaultAmount;
      hideError();
      renderPresets();
      updateCTA();
      return;
    }
    const parsed = parseFloat(raw);
    selectedAmount = isNaN(parsed) ? 0 : parsed;
    renderPresets();
    validateAmount();
    updateCTA();
  });

  function validateAmount() {
    const cMeta = cfg.currencies[currentCurrency];
    if (!selectedAmount || isNaN(selectedAmount) || selectedAmount <= 0) {
      showError("Please enter a valid positive contribution amount.");
      return false;
    }
    if (selectedAmount < cMeta.min) {
      showError(`Minimum contribution in ${currentCurrency} is ${formatMoney(cMeta.min, currentCurrency)}.`);
      return false;
    }
    if (selectedAmount > cMeta.max) {
      showError(`Maximum single contribution in ${currentCurrency} is ${formatMoney(cMeta.max, currentCurrency)}.`);
      return false;
    }
    hideError();
    return true;
  }

  function showError(msg) {
    amountError.textContent = msg;
    amountError.classList.remove("hidden");
  }

  function hideError() {
    amountError.textContent = "";
    amountError.classList.add("hidden");
  }

  function updateCTA() {
    const cMeta = cfg.currencies[currentCurrency];
    const displayAmt = selectedAmount > 0 ? formatMoney(selectedAmount, currentCurrency) : formatMoney(cMeta.defaultAmount, currentCurrency);
    payBtnText.textContent = `Support with ${displayAmt}`;

    if (currentCurrency === "USD" && !usdEnabled) {
      payBtn.disabled = true;
      payBtnText.textContent = "USD Cards Awaiting Gateway Approval";
    } else {
      payBtn.disabled = false;
    }
  }

  function setLoading(isLoading) {
    payBtn.disabled = isLoading;
    if (isLoading) {
      payBtnSpinner.classList.remove("hidden");
    } else {
      payBtnSpinner.classList.add("hidden");
      updateCTA();
    }
  }

  // Handle Form Submission -> Create Server Order -> Open Gateway Checkout
  document.getElementById("supportForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateAmount()) return;

    const supporterName = document.getElementById("supporterName").value.trim();
    const supporterMessage = document.getElementById("supporterMessage").value.trim();

    setLoading(true);

    try {
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: selectedAmount,
          currency: currentCurrency,
          supporterName,
          supporterMessage
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to initialize payment order.");
      }

      if (typeof window.Razorpay === "undefined") {
        throw new Error("Payment checkout script failed to load. Please check your connection and try again.");
      }

      const options = {
        key: data.keyId,
        amount: data.amountSubunits,
        currency: data.currency,
        name: "Prashanth K.S",
        description: "Voluntary Creator Support",
        order_id: data.orderId,
        notes: {
          supporter_name: supporterName || "Anonymous Supporter",
          category: "voluntary_contribution"
        },
        theme: {
          color: "#F59E0B"
        },
        handler: async function (response) {
          // Never trust frontend callback alone — verify on server!
          openModalState("pending", { orderId: data.orderId });
          await verifyWithServer(response, data.orderId);
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
            openModalState("error", {
              heading: "Payment Cancelled",
              message: "You closed the payment window before completing the transaction. No contribution was recorded."
            });
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (resp) {
        setLoading(false);
        openModalState("error", {
          heading: "Payment Failed",
          message: resp.error?.description || "The payment could not be processed. Please try again."
        });
      });

      rzp.open();
      setLoading(false);
    } catch (err) {
      setLoading(false);
      openModalState("error", {
        heading: "Checkout Unavailable",
        message: err.message
      });
    }
  });

  // Server-side verification + webhook polling fallback
  async function verifyWithServer(rzpResponse, orderId) {
    try {
      const res = await fetch("/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpay_order_id: rzpResponse.razorpay_order_id,
          razorpay_payment_id: rzpResponse.razorpay_payment_id,
          razorpay_signature: rzpResponse.razorpay_signature
        })
      });

      const result = await res.json();

      if (res.ok && result.status === "verified") {
        openModalState("success", result.contribution);
        document.getElementById("supportForm").reset();
        setCurrency(currentCurrency);
        return;
      }

      if (result.status === "pending") {
        startOrderPolling(orderId);
        return;
      }

      openModalState("error", {
        heading: "Verification Failed",
        message: result.error || "We could not verify this payment. If money was debited, it will update automatically once settled."
      });
    } catch (err) {
      startOrderPolling(orderId);
    }
  }

  // Poll /api/order-status for up to 30 seconds if UPI bank settlement is delayed
  function startOrderPolling(orderId) {
    let attempts = 0;
    const maxAttempts = 10;
    clearInterval(pollTimer);

    pollTimer = setInterval(async () => {
      attempts++;
      try {
        const res = await fetch(`/api/order-status?orderId=${encodeURIComponent(orderId)}`);
        const data = await res.json();

        if (data.status === "verified") {
          clearInterval(pollTimer);
          openModalState("success", data.contribution);
          document.getElementById("supportForm").reset();
          setCurrency(currentCurrency);
        } else if (data.status === "failed") {
          clearInterval(pollTimer);
          openModalState("error", {
            heading: "Payment Failed",
            message: "The payment was declined by the bank or UPI provider."
          });
        } else if (attempts >= maxAttempts) {
          clearInterval(pollTimer);
          document.getElementById("pendingStatusText").textContent =
            "Your bank is still processing this transaction. Once confirmed by the gateway webhook, your support will automatically appear on the leaderboard.";
        }
      } catch (_) {
        // Ignore transient network errors during poll
      }
    }, 3000);
  }

  // Modal State Controller
  function openModalState(state, payload = {}) {
    const overlay = document.getElementById("paymentModalOverlay");
    const sSuccess = document.getElementById("modalStateSuccess");
    const sPending = document.getElementById("modalStatePending");
    const sError = document.getElementById("modalStateError");

    sSuccess.classList.add("hidden");
    sPending.classList.add("hidden");
    sError.classList.add("hidden");

    if (state === "success") {
      document.getElementById("receiptAmount").textContent = formatMoney(payload.amount, payload.currency);
      document.getElementById("receiptName").textContent = payload.displayName || "Anonymous Supporter";
      document.getElementById("receiptRef").textContent = payload.referenceId || "Verified";
      document.getElementById("receiptDate").textContent = payload.verifiedAt
        ? new Date(payload.verifiedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
        : new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

      const msgRow = document.getElementById("receiptMessageRow");
      if (payload.message) {
        document.getElementById("receiptMessage").textContent = `"${payload.message}"`;
        msgRow.classList.remove("hidden");
      } else {
        msgRow.classList.add("hidden");
      }
      sSuccess.classList.remove("hidden");
    } else if (state === "pending") {
      document.getElementById("pendingOrderRef").textContent = payload.orderId ? `Order: ${payload.orderId}` : "";
      sPending.classList.remove("hidden");
    } else {
      document.getElementById("errorModalHeading").textContent = payload.heading || "Payment Not Completed";
      document.getElementById("errorModalMessage").textContent = payload.message || "Please try again.";
      sError.classList.remove("hidden");
    }

    overlay.classList.remove("hidden");
  }

  window.closePaymentModal = function () {
    clearInterval(pollTimer);
    document.getElementById("paymentModalOverlay").classList.add("hidden");
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Check server gateway capabilities on load (e.g. whether USD cards are enabled)
  async function checkGatewayCapabilities() {
    try {
      const res = await fetch("/api/order-status?capabilities=1");
      if (res.ok) {
        const data = await res.json();
        usdEnabled = Boolean(data.usdEnabled);
      }
    } catch (_) {
      usdEnabled = false;
    }
    setCurrency(currentCurrency);
  }

  initConfigUI();
  checkGatewayCapabilities();
})();

```

---

## STAGE 2 (PART B) — Public Supporters Leaderboard (`public/supporters.html` & `public/js/leaderboard.js`)

### `public/supporters.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My Supporters ❤️ — Prashanth K.S</title>
  <meta name="description" content="Public leaderboard celebrating the wonderful supporters who help keep Prashanth's tools free for everyone." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'sans-serif'],
            display: ['Plus Jakarta Sans', 'sans-serif'],
          }
        }
      }
    };
  </script>
  <style>
    body { background-color: #f8fafc; color: #0f172a; -webkit-font-smoothing: antialiased; }
    .font-heading { font-family: 'Plus Jakarta Sans', sans-serif; }
  </style>
</head>
<body class="min-h-screen flex flex-col justify-between">

  <!-- Navbar -->
  <header class="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
    <div class="max-w-2xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
      <a href="/" class="flex items-center gap-3 min-w-0 group">
        <div class="w-9 h-9 rounded-full overflow-hidden border border-slate-200 bg-amber-50 flex-shrink-0">
          <img
            src="/assets/profile.jpg"
            alt="Prashanth K.S"
            class="w-full h-full object-cover"
            onerror="this.style.display='none'; this.nextElementSibling.classList.remove('hidden');"
          />
          <div class="hidden w-full h-full flex items-center justify-center bg-amber-500 text-white font-heading font-bold text-xs">
            PK
          </div>
        </div>
        <span class="font-heading font-bold text-slate-900 text-base sm:text-lg tracking-tight truncate group-hover:text-amber-600 transition-colors">
          Support Prashanth
        </span>
      </a>

      <a
        href="/"
        class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-amber-500 text-white hover:bg-amber-600 transition-all flex-shrink-0 shadow-2xs"
      >
        <span>Support Now</span>
        <span>💛</span>
      </a>
    </div>
  </header>

  <!-- Main Leaderboard Content -->
  <main class="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
    <div class="text-center space-y-2.5 max-w-lg mx-auto">
      <h1 class="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
        People Who Make It Possible ❤️
      </h1>
      <p class="text-sm text-slate-600 leading-relaxed">
        Every contribution, big or small, helps keep my projects free and growing. This leaderboard celebrates the wonderful people who support my journey.
      </p>
    </div>

    <!-- Loading Skeleton -->
    <div id="leaderboardLoading" class="space-y-3">
      <div class="h-20 bg-white rounded-2xl border border-slate-200/80 animate-pulse"></div>
      <div class="h-20 bg-white rounded-2xl border border-slate-200/80 animate-pulse"></div>
      <div class="h-20 bg-white rounded-2xl border border-slate-200/80 animate-pulse"></div>
    </div>

    <!-- Empty State -->
    <div id="leaderboardEmpty" class="hidden bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
      <div class="text-3xl">🌱</div>
      <h2 class="font-heading font-bold text-lg text-slate-900">Be the First Supporter!</h2>
      <p class="text-sm text-slate-500 max-w-sm mx-auto">
        No verified contributions yet. Your support will be celebrated right here at the top of the leaderboard.
      </p>
      <div class="pt-2">
        <a href="/" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition-colors">
          Support Prashanth 💛
        </a>
      </div>
    </div>

    <!-- Error State -->
    <div id="leaderboardError" class="hidden bg-rose-50 rounded-2xl border border-rose-200 p-6 text-center text-sm text-rose-700">
      Unable to load supporters at the moment. Please refresh the page shortly.
    </div>

    <!-- Leaderboard List Container -->
    <div id="leaderboardList" class="hidden space-y-3"></div>
  </main>

  <!-- Footer -->
  <footer class="bg-white border-t border-slate-200/80 mt-12">
    <div class="max-w-2xl mx-auto px-4 sm:px-6 py-8 text-center space-y-4">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
        <span class="text-emerald-600 font-bold">✓</span>
        <span>Direct support &bull; No creator-platform commission</span>
      </div>
      <div class="space-y-1">
        <p class="text-sm font-semibold text-slate-800">Built with ❤️ by Prashanth K.S</p>
        <p class="text-xs text-slate-500">Supporting independent development and free tools.</p>
      </div>
      <nav class="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 pt-2">
        <a href="/" class="hover:text-slate-900 transition-colors">Home</a>
        <a href="/supporters.html" class="hover:text-slate-900 transition-colors">My Supporters</a>
        <a href="/privacy.html" class="hover:text-slate-900 transition-colors">Privacy Policy</a>
        <a href="/terms.html" class="hover:text-slate-900 transition-colors">Terms</a>
        <a href="/refunds.html" class="hover:text-slate-900 transition-colors">Refund &amp; Payment Info</a>
      </nav>
    </div>
  </footer>

  <script src="/js/leaderboard.js"></script>
</body>
</html>

```

### `public/js/leaderboard.js`

```javascript
// public/js/leaderboard.js
(async function () {
  const loadingEl = document.getElementById("leaderboardLoading");
  const emptyEl = document.getElementById("leaderboardEmpty");
  const errorEl = document.getElementById("leaderboardError");
  const listEl = document.getElementById("leaderboardList");

  function formatContribution(item) {
    if (item.primary_currency === "USD") {
      const usdStr = "$" + Number(item.primary_amount).toLocaleString("en-US", { maximumFractionDigits: 2 });
      const inrStr = "₹" + Math.round(Number(item.total_inr_equivalent)).toLocaleString("en-IN");
      return `${usdStr} <span class="text-xs font-normal text-slate-400">(~${inrStr})</span>`;
    }
    return "₹" + Number(item.primary_amount).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }

  function getRankBadge(rank) {
    if (rank === 1) {
      return `<div class="w-10 h-10 rounded-full bg-amber-100 border border-amber-300 text-amber-800 font-heading font-extrabold text-base flex items-center justify-center flex-shrink-0">🥇</div>`;
    }
    if (rank === 2) {
      return `<div class="w-10 h-10 rounded-full bg-slate-100 border border-slate-300 text-slate-700 font-heading font-extrabold text-base flex items-center justify-center flex-shrink-0">🥈</div>`;
    }
    if (rank === 3) {
      return `<div class="w-10 h-10 rounded-full bg-orange-100 border border-orange-300 text-orange-800 font-heading font-extrabold text-base flex items-center justify-center flex-shrink-0">🥉</div>`;
    }
    return `<div class="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 text-slate-500 font-heading font-bold text-sm flex items-center justify-center flex-shrink-0">#${rank}</div>`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  try {
    const res = await fetch("/api/leaderboard");
    if (!res.ok) throw new Error("Failed to fetch leaderboard");
    const { supporters } = await res.json();

    loadingEl.classList.add("hidden");

    if (!supporters || supporters.length === 0) {
      emptyEl.classList.remove("hidden");
      return;
    }

    listEl.innerHTML = supporters
      .map((s) => {
        const isTop3 = s.rank <= 3;
        const dateLabel = s.last_supported_at
          ? new Date(s.last_supported_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
          : "";
        return `
          <article class="bg-white rounded-2xl border ${
            s.rank === 1 ? "border-amber-300 shadow-sm ring-1 ring-amber-400/20" : "border-slate-200/90 shadow-2xs"
          } p-4 sm:p-5 flex items-start justify-between gap-3.5 transition-all">
            <div class="flex items-start gap-3.5 min-w-0">
              ${getRankBadge(s.rank)}
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h2 class="font-heading font-bold text-slate-900 text-sm sm:text-base truncate">
                    ${escapeHtml(s.display_name || "Anonymous Supporter")}
                  </h2>
                  ${
                    isTop3
                      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-amber-50 text-amber-700 border border-amber-200">Top Supporter</span>`
                      : ""
                  }
                </div>
                ${
                  s.latest_message
                    ? `<p class="text-xs sm:text-sm text-slate-600 mt-1 break-words">"${escapeHtml(s.latest_message)}"</p>`
                    : ""
                }
                <p class="text-[11px] text-slate-400 mt-1.5">
                  ${s.contribution_count > 1 ? `${s.contribution_count} contributions &bull; ` : ""}Last supported ${dateLabel}
                </p>
              </div>
            </div>

            <div class="text-right flex-shrink-0">
              <div class="font-heading font-extrabold text-base sm:text-lg text-slate-900">
                ${formatContribution(s)}
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    listEl.classList.remove("hidden");
  } catch (err) {
    loadingEl.classList.add("hidden");
    errorEl.classList.remove("hidden");
  }
})();

```

---

## STAGE 4 & 5 — Vercel Serverless Backend & Signed Webhooks

### Shared Server Helper (`api/_lib/clients.js`)

```javascript
// api/_lib/clients.js
const Razorpay = require("razorpay");
const { createClient } = require("@supabase/supabase-js");

function getRazorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Payment gateway credentials are not configured on the server.");
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
}

function getSupabaseAdmin() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Database credentials are not configured on the server.");
  }
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false }
  });
}

// Fetch live USD -> INR rate with documented fallback
async function getUsdToInrRate() {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    if (res.ok) {
      const data = await res.json();
      if (data && data.rates && typeof data.rates.INR === "number") {
        return Number(data.rates.INR.toFixed(6));
      }
    }
  } catch (_) {
    // Fallback to configured rate if external FX API is unreachable
  }
  return Number(process.env.FALLBACK_USD_INR_RATE || 84.0);
}

module.exports = {
  getRazorpayClient,
  getSupabaseAdmin,
  getUsdToInrRate
};

```

### 1. Create Order Endpoint (`api/create-order.js`)

```javascript
// api/create-order.js
const crypto = require("crypto");
const { getRazorpayClient, getSupabaseAdmin, getUsdToInrRate } = require("./_lib/clients");

const LIMITS = {
  INR: { min: 10, max: 100000 },
  USD: { min: 1, max: 1000 }
};

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { amount, currency, supporterName, supporterMessage } = req.body || {};

    if (!currency || !LIMITS[currency]) {
      return res.status(400).json({ error: "Unsupported currency. Choose INR or USD." });
    }

    if (currency === "USD" && process.env.ENABLE_USD_PAYMENTS !== "true") {
      return res.status(403).json({
        error: "USD international card payments are awaiting gateway activation. Please use INR."
      });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ error: "Invalid contribution amount." });
    }

    const { min, max } = LIMITS[currency];
    if (numericAmount < min || numericAmount > max) {
      return res.status(400).json({
        error: `Amount must be between ${min} and ${max} ${currency}.`
      });
    }

    const cleanName = typeof supporterName === "string" && supporterName.trim()
      ? supporterName.trim().slice(0, 60)
      : "Anonymous Supporter";

    const cleanMessage = typeof supporterMessage === "string" && supporterMessage.trim()
      ? supporterMessage.trim().slice(0, 280)
      : null;

    // Exchange rate snapshot at creation time
    const exchangeRate = currency === "USD" ? await getUsdToInrRate() : 1.0;
    const normalizedInr = Number((numericAmount * exchangeRate).toFixed(2));
    const amountSubunits = Math.round(numericAmount * 100); // Paise or Cents

    const razorpay = getRazorpayClient();
    const supabase = getSupabaseAdmin();

    const receiptId = `sup_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;

    const order = await razorpay.orders.create({
      amount: amountSubunits,
      currency,
      receipt: receiptId,
      notes: {
        payment_category: "voluntary_contribution",
        supporter_display_name: cleanName,
        supporter_message: cleanMessage || ""
      }
    });

    // Upsert supporter record only for named supporters; anonymous stays ungrouped
    let supporterId = null;
    if (cleanName !== "Anonymous Supporter") {
      const supporterKey = `name:${cleanName.toLowerCase()}`;
      const { data: supporterRow, error: supErr } = await supabase
        .from("supporters")
        .upsert(
          { supporter_key: supporterKey, display_name: cleanName, updated_at: new Date().toISOString() },
          { onConflict: "supporter_key" }
        )
        .select("id")
        .single();

      if (!supErr && supporterRow) {
        supporterId = supporterRow.id;
      }
    }

    const { error: insertErr } = await supabase.from("contributions").insert({
      supporter_id: supporterId,
      supporter_display_name: cleanName,
      supporter_message: cleanMessage,
      amount: numericAmount,
      currency,
      normalized_amount_inr: normalizedInr,
      exchange_rate: exchangeRate,
      gateway: "razorpay",
      gateway_order_id: order.id,
      payment_status: "created"
    });

    if (insertErr) {
      throw new Error("Failed to record order in database.");
    }

    return res.status(200).json({
      orderId: order.id,
      amountSubunits,
      currency,
      keyId: process.env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error("create-order error:", err.message);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
};

```

### 2. Server-Side Payment Verification Endpoint (`api/verify-payment.js`)

```javascript
// api/verify-payment.js
const crypto = require("crypto");
const { getRazorpayClient, getSupabaseAdmin } = require("./_lib/clients");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing payment verification parameters." });
    }

    // 1. Cryptographically verify Razorpay Checkout signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const sigValid = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, "utf8"),
      Buffer.from(String(razorpay_signature), "utf8")
    );

    if (!sigValid) {
      return res.status(400).json({ error: "Invalid payment signature." });
    }

    // 2. Independently fetch payment status from Razorpay API
    const razorpay = getRazorpayClient();
    const supabase = getSupabaseAdmin();

    const payment = await razorpay.payments.fetch(razorpay_payment_id);
    if (payment.order_id !== razorpay_order_id) {
      return res.status(400).json({ error: "Order ID mismatch." });
    }

    const { data: existing, error: fetchErr } = await supabase
      .from("contributions")
      .select("*")
      .eq("gateway_order_id", razorpay_order_id)
      .single();

    if (fetchErr || !existing) {
      return res.status(404).json({ error: "Contribution order not found." });
    }

    // Verify amount matches server record
    const expectedSubunits = Math.round(Number(existing.amount) * 100);
    if (payment.amount !== expectedSubunits || payment.currency !== existing.currency) {
      return res.status(400).json({ error: "Amount or currency mismatch detected." });
    }

    if (payment.status === "captured") {
      const verifiedAt = existing.verified_at || new Date().toISOString();

      await supabase
        .from("contributions")
        .update({
          gateway_payment_id: razorpay_payment_id,
          payment_status: "verified",
          verified_at: verifiedAt
        })
        .eq("gateway_order_id", razorpay_order_id);

      return res.status(200).json({
        status: "verified",
        contribution: {
          amount: existing.amount,
          currency: existing.currency,
          displayName: existing.supporter_display_name,
          message: existing.supporter_message,
          referenceId: razorpay_payment_id,
          verifiedAt
        }
      });
    }

    if (payment.status === "authorized" || payment.status === "created") {
      await supabase
        .from("contributions")
        .update({
          gateway_payment_id: razorpay_payment_id,
          payment_status: "pending"
        })
        .eq("gateway_order_id", razorpay_order_id);

      return res.status(200).json({ status: "pending" });
    }

    return res.status(400).json({
      status: "failed",
      error: `Payment status is ${payment.status}.`
    });
  } catch (err) {
    console.error("verify-payment error:", err.message);
    return res.status(500).json({ error: "Payment verification failed." });
  }
};

```

### 3. Signed Webhook Handler (`api/webhook-razorpay.js`)

Handles asynchronous bank confirmations, duplicate webhooks (`payment_webhook_events` idempotency table), failures, and refunds.

```javascript
// api/webhook-razorpay.js
const crypto = require("crypto");
const { getSupabaseAdmin } = require("./_lib/clients");

// Disable Vercel's default body parser so we can verify the exact raw webhook payload
export const config = {
  api: {
    bodyParser: false
  }
};

async function getRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const rawBody = await getRawBody(req);
    const signature = req.headers["x-razorpay-signature"];
    const eventId = req.headers["x-razorpay-event-id"];

    if (!signature || !process.env.RAZORPAY_WEBHOOK_SECRET) {
      return res.status(400).json({ error: "Missing webhook signature or secret." });
    }

    // 1. Verify HMAC-SHA256 webhook signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest("hex");

    const isValid =
      signature.length === expectedSignature.length &&
      crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));

    if (!isValid) {
      return res.status(401).json({ error: "Invalid webhook signature." });
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    const eventType = payload.event;
    const paymentEntity = payload.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id;
    const paymentId = paymentEntity?.id;

    const supabase = getSupabaseAdmin();

    // 2. Idempotency check (prevent duplicate webhook processing)
    const uniqueEventKey = eventId || `${eventType}:${paymentId}:${orderId}`;
    const { data: alreadyProcessed } = await supabase
      .from("payment_webhook_events")
      .select("id")
      .eq("event_id", uniqueEventKey)
      .maybeSingle();

    if (alreadyProcessed) {
      return res.status(200).json({ status: "duplicate_ignored" });
    }

    await supabase.from("payment_webhook_events").insert({
      gateway: "razorpay",
      event_id: uniqueEventKey,
      event_type: eventType,
      gateway_order_id: orderId || null
    });

    if (!orderId) {
      return res.status(200).json({ status: "ignored_no_order" });
    }

    // 3. Process confirmed payment lifecycle transitions
    if (eventType === "payment.captured" || eventType === "order.paid") {
      await supabase
        .from("contributions")
        .update({
          gateway_payment_id: paymentId,
          payment_status: "verified",
          verified_at: new Date().toISOString()
        })
        .eq("gateway_order_id", orderId)
        .neq("payment_status", "refunded");
    } else if (eventType === "payment.failed") {
      await supabase
        .from("contributions")
        .update({
          gateway_payment_id: paymentId,
          payment_status: "failed",
          failure_reason: paymentEntity?.error_description || "Payment failed"
        })
        .eq("gateway_order_id", orderId)
        .in("payment_status", ["created", "pending"]);
    } else if (eventType === "refund.processed" || eventType === "payment.refunded") {
      await supabase
        .from("contributions")
        .update({
          payment_status: "refunded"
        })
        .eq("gateway_order_id", orderId);
    }

    return res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("webhook-razorpay error:", err.message);
    return res.status(500).json({ error: "Webhook processing error" });
  }
};

```

### 4. Safe Order Status & Capabilities Endpoint (`api/order-status.js`)

```javascript
// api/order-status.js
const { getSupabaseAdmin } = require("./_lib/clients");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Expose non-sensitive feature flags to frontend
  if (req.query.capabilities === "1") {
    return res.status(200).json({
      usdEnabled: process.env.ENABLE_USD_PAYMENTS === "true"
    });
  }

  const orderId = String(req.query.orderId || "").trim();
  if (!orderId) {
    return res.status(400).json({ error: "Missing orderId" });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("contributions")
      .select("amount, currency, supporter_display_name, supporter_message, payment_status, gateway_payment_id, verified_at")
      .eq("gateway_order_id", orderId)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (data.payment_status === "verified") {
      return res.status(200).json({
        status: "verified",
        contribution: {
          amount: data.amount,
          currency: data.currency,
          displayName: data.supporter_display_name,
          message: data.supporter_message,
          referenceId: data.gateway_payment_id,
          verifiedAt: data.verified_at
        }
      });
    }

    return res.status(200).json({ status: data.payment_status });
  } catch (err) {
    return res.status(500).json({ error: "Unable to check order status" });
  }
};

```

### 5. Public Leaderboard Endpoint (`api/leaderboard.js`)

```javascript
// api/leaderboard.js
const { getSupabaseAdmin } = require("./_lib/clients");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("public_supporters_leaderboard")
      .select("rank, display_name, primary_amount, primary_currency, total_inr_equivalent, contribution_count, latest_message, last_supported_at");

    if (error) {
      throw error;
    }

    res.setHeader("Cache-Control", "s-maxage=15, stale-while-revalidate=30");
    return res.status(200).json({ supporters: data || [] });
  } catch (err) {
    console.error("leaderboard error:", err.message);
    return res.status(500).json({ error: "Failed to load supporters leaderboard." });
  }
};

```

---

## STAGE 2 (PART C) — Legal & Compliance Pages (`privacy.html`, `terms.html`, `refunds.html`)

Payment gateways (Razorpay / Cashfree) require live, accessible **Privacy Policy**, **Terms**, and **Refund & Payment Info** pages before approving your merchant account. Save these three lightweight white-themed pages in `/public/`:

### `public/privacy.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy — Support Prashanth K.S</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-800 antialiased">
  <main class="max-w-2xl mx-auto px-4 py-12 space-y-6">
    <a href="/" class="text-sm font-semibold text-amber-600 hover:underline">&larr; Back to Home</a>
    <div class="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-2xs">
      <h1 class="text-2xl font-bold text-slate-900">Privacy Policy</h1>
      <p class="text-xs text-slate-400">Last updated: November 2026</p>
      <p class="text-sm leading-relaxed">
        This website is operated by <strong>Prashanth K.S</strong> to accept voluntary creator contributions supporting free online software tools.
      </p>
      <h2 class="text-base font-bold text-slate-900 pt-2">1. Information We Collect</h2>
      <p class="text-sm leading-relaxed">
        When you make a contribution, we collect the display name and optional message you voluntarily enter, along with payment transaction references provided by our payment processor (Razorpay). We do not collect or store your bank account numbers, UPI PINs, or card details on our servers.
      </p>
      <h2 class="text-base font-bold text-slate-900 pt-2">2. Public Leaderboard Visibility</h2>
      <p class="text-sm leading-relaxed">
        Only your chosen display name (or "Anonymous Supporter"), contribution amount, date, and optional message are shown on the public Supporters Leaderboard. Internal transaction IDs and payment metadata are kept private.
      </p>
      <h2 class="text-base font-bold text-slate-900 pt-2">3. Contact</h2>
      <p class="text-sm leading-relaxed">
        For data removal or privacy questions, contact Prashanth K.S via the links listed on the main profile page.
      </p>
    </div>
  </main>
</body>
</html>

```

### `public/terms.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Terms of Use — Support Prashanth K.S</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-800 antialiased">
  <main class="max-w-2xl mx-auto px-4 py-12 space-y-6">
    <a href="/" class="text-sm font-semibold text-amber-600 hover:underline">&larr; Back to Home</a>
    <div class="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-2xs">
      <h1 class="text-2xl font-bold text-slate-900">Terms &amp; Conditions</h1>
      <p class="text-sm leading-relaxed">
        By using this website or making a contribution, you agree to the following terms:
      </p>
      <ul class="list-disc pl-5 text-sm space-y-2 leading-relaxed">
        <li><strong>Voluntary Contributions:</strong> Contributions made on the creator support page are voluntary personal gifts to support independent software development by Prashanth K.S. They do not constitute a purchase of goods, SaaS subscriptions, equity, or tax-deductible charitable donations under Section 80G.</li>
        <li><strong>Separate Digital Products:</strong> Any future paid digital products or services offered will be clearly labeled with separate pricing and checkout flows.</li>
        <li><strong>Moderation:</strong> Prashanth K.S reserves the right to hide or remove abusive, spam, or unlawful display names or messages from the public leaderboard.</li>
      </ul>
    </div>
  </main>
</body>
</html>

```

### `public/refunds.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Refund &amp; Payment Information — Support Prashanth K.S</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-800 antialiased">
  <main class="max-w-2xl mx-auto px-4 py-12 space-y-6">
    <a href="/" class="text-sm font-semibold text-amber-600 hover:underline">&larr; Back to Home</a>
    <div class="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-2xs">
      <h1 class="text-2xl font-bold text-slate-900">Refund &amp; Payment Information</h1>
      <p class="text-sm leading-relaxed">
        All payments are processed securely via our authorized payment gateway partner (Razorpay) and settled directly to Prashanth K.S's verified bank account.
      </p>
      <h2 class="text-base font-bold text-slate-900 pt-2">1. Voluntary Contributions</h2>
      <p class="text-sm leading-relaxed">
        Because creator contributions are voluntary gifts made without expectation of deliverables, contributions are generally non-refundable once verified.
      </p>
      <h2 class="text-base font-bold text-slate-900 pt-2">2. Accidental Duplicate Payments</h2>
      <p class="text-sm leading-relaxed">
        If a technical or network issue caused an accidental duplicate charge, please reach out within 7 days with your payment reference ID. Verified duplicate transactions will be refunded to the original payment method within 5–7 business days.
      </p>
    </div>
  </main>
</body>
</html>

```

---

## STAGE 6 — Project Configuration, Deployment & Testing Guide

### 1. `package.json`

```json
{
  "name": "prashanth-creator-support",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "vercel dev"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.49.1",
    "razorpay": "^2.9.6"
  }
}

```

### 2. `vercel.json`

```json
{
  "cleanUrls": true,
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
      ]
    }
  ]
}

```

### 3. Environment Variable Template (`.env.example`)

```text
# Supabase Server Credentials (NEVER expose in frontend)
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Razorpay Credentials (Use rzp_test_... for Sandbox, rzp_live_... after KYC approval)
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret

# Feature Flags & FX Fallback
# Set to "true" ONLY after Razorpay enables International Cards on your merchant account
ENABLE_USD_PAYMENTS=false
FALLBACK_USD_INR_RATE=84.0

```

### 4. Step-by-Step Deployment & Account Setup Checklist

1. **Credentials & Assets You Must Supply:**
* Add your circular profile photo at `public/assets/profile.jpg` and banner image at `public/assets/banner.jpg` (or update paths in `public/js/config.js`).
* Add your live URL for **AstroAnimate** in `public/js/config.js` (`Easy Resume AI` is already wired to `[https://easyresume-ai.vercel.app/](https://easyresume-ai.vercel.app/)`).




2. **Supabase Setup (Free Tier):**
* Create a new Supabase project in `ap-south-1` (Mumbai) for lowest latency in India.
* Paste and run `supabase/schema.sql` in the **SQL Editor**.
* Copy **Project URL** and **service_role secret** from *Project Settings → API*.


3. **GitHub & Vercel Deployment (Free Hobby Plan):**
* Push this repository to GitHub.
* Import the GitHub repo in **Vercel**, set **Output Directory** to `public`, and add all variables from `.env.example` in **Vercel → Settings → Environment Variables**.
* Deploy to get your live `.vercel.app` domain.


4. **Razorpay Merchant & Webhook Setup:**
* Complete Individual KYC on Razorpay using your PAN, bank account, and live Vercel URL (which includes the required Privacy, Terms, and Refund pages).
* In Razorpay Dashboard → **Developers → Webhooks**, add `https://<your-domain>.vercel.app/api/webhook-razorpay`, generate a **Webhook Secret**, save it in Vercel as `RAZORPAY_WEBHOOK_SECRET`, and subscribe to:
* `payment.captured`
* `payment.failed`
* `order.paid`
* `refund.processed`


* Test end-to-end using `rzp_test_...` keys first (verify that failed payments stay out of the leaderboard, duplicate webhook calls are ignored in `payment_webhook_events`, and verified payments appear ranked on `/supporters.html`) before switching to `rzp_live_...`.
