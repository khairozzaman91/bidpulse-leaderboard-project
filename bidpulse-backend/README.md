# bidpulse Backend

A live **Pay-to-Rank** product launch, deal discovery, and competitive leaderboard backend built with **Go**, **Gin**, **PostgreSQL**, and **SQLx** using **Domain-Driven Design (DDD)**.

---

## 1. How the Backend Works (End-to-End Flow)

1. **Product Submission & Bid Checkout (`POST /api/v1/bids/checkout`):**
   - A founder submits their product details (`title`, `tagline`, `url`, `category`, optional `promo_code`, `promo_discount`) along with a bid amount in USD.
   - The backend validates the bid rules (currently minimum **$10 USD**; if `claim_top_spot: true`, the bid must exceed the current #1 listing's `daily_spent` by at least **$5 USD**).
   - An **SSRF-Safe Metadata Fetcher** visits the product URL (blocking private/localhost IPs) to extract its `og:image` preview and `favicon`.
   - If the URL already exists in the database, the system prepares a **top-up** for that listing instead of creating a duplicate entry.
   - A `pending` transaction is created in `bid_transactions`, returning a `listing_id` and `gateway_order_id`. *(Unpaid listings do not appear on the public leaderboard).*

2. **Payment Confirmation & Atomic Rank Update (`POST /api/v1/webhooks/sandbox-pay` or `/payment`):**
   - When payment succeeds (via Sandbox endpoint in development or HMAC-SHA256 signed webhook in production), PostgreSQL locks the transaction and listing rows (`SELECT ... FOR UPDATE`) to prevent duplicate processing or race conditions.
   - The transaction status changes to `paid`, `is_active` is set to `TRUE`, and `daily_spent`, `weekly_spent`, and `all_time_spent` increase by the paid USD amount.
   - The listing immediately goes live on the leaderboards at its earned rank.

3. **Live Ranking & Sorting (`GET /api/v1/leaderboard`):**
   - Listings are sorted in descending order by spend (`daily_spent`, `weekly_spent`, or `all_time_spent`).
   - If two listings have the exact same spend, the one that bid earlier (`last_bid_at ASC`) ranks higher.

4. **Visitor Engagement (`Boost` & `Click`):**
   - Visitors can give a free daily boost (`POST /api/v1/listings/:id/boost`). The backend hashes the visitor's IP with `IP_HASH_SALT` and enforces **1 boost per listing per IP per day**.
   - Clicking a product outbound link triggers `POST /api/v1/listings/:id/click`, incrementing `clicks_count` so founders can measure real traffic.

---

## 2. What Users Get (Value for Founders & Visitors)

### For Founders & Makers
- **Guaranteed Visibility:** Skip arbitrary algorithms—rank #1 or top-10 directly based on transparent USD bids across **Daily**, **Weekly**, and **All-Time** boards.
- **Automated Rich Previews:** Product `og:image` and `favicon` are fetched automatically from the submitted URL.
- **Promo Code Distribution:** Showcase exclusive discount codes (`promo_code` + `promo_discount`) directly on the leaderboard card to drive conversions.
- **Real-Time Traction Metrics:** Track exact `clicks_count` (visitors sent to your site), `boost_count` (community upvotes), and total spend (`daily_spent`, `weekly_spent`, `all_time_spent`).
- **Cumulative Top-Ups:** Bidding again on an existing URL adds to its cumulative spend to climb higher without losing historical clicks or boosts.

### For Visitors & Deal Hunters
- **Curated Trending Launches:** Discover active, verified launches ranked by real market demand.
- **Instant Deals & Promo Codes:** Access founder-submitted discount codes in one click.
- **Free Daily Upvotes:** Support favorite tools once per day without needing an account.

---

## 3. Complete API Reference

### Health Check
- **`GET /health`**
  - **Purpose:** Verify the API server is running and check active `PAYMENT_MODE` (`sandbox` or `production`).
  - **Response (`200 OK`):**
    ```json
    {
      "status": "ok",
      "mode": "sandbox"
    }
    ```

### Create Bid Checkout
- **`POST /api/v1/bids/checkout`**
  - **Purpose:** Submit a product URL, validate bid rules, fetch metadata, and generate a pending payment order.
  - **Request Body:**
    ```json
    {
      "title": "PromptFlow AI",
      "tagline": "Automate your daily developer workflows in seconds",
      "url": "[https://github.com](https://github.com)",
      "category": "ai-agents",
      "promo_code": "BIDPULSE20",
      "promo_discount": "20% OFF",
      "founder_x_handle": "khairozzaman91",
      "founder_email": "founder@example.com",
      "amount_usd": 15,
      "claim_top_spot": true
    }
    ```
  - **Response (`200 OK`):** Returns `listing_id`, `gateway_order_id`, `amount_usd`, and checkout status (`pending`).

### Confirm Sandbox Payment (Development)
- **`POST /api/v1/webhooks/sandbox-pay`**
  - **Purpose:** Simulate a completed payment in `sandbox` mode and activate/update the listing's leaderboard rank.
  - **Request Body:**
    ```json
    {
      "order_id": "<gateway_order_id>"
    }
    ```
  - **Response (`200 OK`):** Returns the updated active listing object with `daily_spent`, `weekly_spent`, `all_time_spent`, `preview_image_url`, and `favicon_url`.

### Production Payment Webhook
- **`POST /api/v1/webhooks/payment`**
  - **Purpose:** Receives payment confirmation from the live payment gateway, verifies the HMAC-SHA256 signature using `WEBHOOK_SECRET`, and atomically credits the listing.

### Fetch Leaderboard
- **`GET /api/v1/leaderboard?board=daily&category=ai-agents`**
  - **Purpose:** Retrieve ranked active listings.
  - **Query Params:**
    - `board`: `daily` (default), `weekly`, or `all_time`
    - `category` *(optional)*: Filter by category (e.g., `ai-agents`, `saas`, `dev-tools`)
  - **Response (`200 OK`):** Ordered list of active listings with rank data, spend totals, promo details, `boost_count`, and `clicks_count`.

### Daily Free Boost
- **`POST /api/v1/listings/:id/boost`**
  - **Purpose:** Increment `boost_count` by 1 for a listing. Limited to once per IP per listing per day.
  - **Response:** `200 OK` with updated `boost_count`, or `409 Conflict` if already boosted today from the same IP.

### Track Outbound Click
- **`POST /api/v1/listings/:id/click`**
  - **Purpose:** Increment `clicks_count` by 1 when a visitor clicks through to the product URL.
  - **Response (`200 OK`):** Returns updated `clicks_count`.

---

## 4. Tech Stack & Database Tables
- **Stack:** Go, Gin, PostgreSQL, SQLx, `godotenv`
- **Database (`bidpulse`):**
  - `listings` — Product details, metadata URLs, spend tiers (`daily_spent`, `weekly_spent`, `all_time_spent`), `boost_count`, `clicks_count`, and ranking timestamps.
  - `bid_transactions` — Order ledger (`gateway_order_id`, `amount_usd`, `status`: `pending` | `paid` | `failed`).
  - `listing_boosts` — Daily IP-hash deduplication table `(listing_id, voter_ip_hash, boosted_date)`.

---

## 5. Planned Next Updates (3 Features)
1. **Lower Minimum Bid to $5 USD:** Reduce minimum initial bid from `$10` to `$5` so users can bid any custom amount starting at `$5`.
2. **24-Hour Submission Rate & URL Cooldown:**
   - Allow a maximum of **5 different product URLs per user/IP within 24 hours**.
   - Enforce a **24-hour cooldown on the same URL** so an identical URL can only be submitted once every 24 hours.
3. **Total Bid Count (`bid_count`) in API Responses:** Expose the total number of confirmed bids placed on each listing alongside `clicks_count` and `boost_count`.

# Auth & Migration Testing Note

## 1. Changes Made Today
- Added `users` table and `user_id` ownership columns/indexes (`listings`, `bid_transactions`) in `migrations/001_init.sql`.
- Added automatic startup migration runner in `internal/infrastructure/database/migrate.go` tracked via `schema_migrations`.
- Wired `database.RunMigrations(db, "migrations")` into `cmd/api/main.go` after DB initialization.
- Verified JWT-based authentication flow (`/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/me`).

## 2. Postman Test Checklist (Completed)
- **Register (`POST /api/v1/auth/register`)**: Sent JSON `{ "email": "...", "password": "..." }` -> `201 Created`.
- **Login (`POST /api/v1/auth/login`)**: Sent credentials -> `200 OK` with Bearer JWT token.
- **Protected Profile (`GET /api/v1/auth/me`)**:
  - With `Authorization: Bearer <token>` -> `200 OK` returning authenticated user details.
  - Without token / invalid token -> `401 Unauthorized`.
- **Multi-User Session Check**: Verified separate tokens for different test users (`User A` and `User B`).

## 3. Next Step
- Enforce `user_id` ownership on listing/bid creation and filter user-specific endpoints with `WHERE user_id = $1` so users only view/manage their own data.