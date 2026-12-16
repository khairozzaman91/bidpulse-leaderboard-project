## Full Frontend Workflow

The BidPulse frontend is built with Next.js (App Router), TypeScript, and Tailwind CSS, managing listing submissions, bid calculations, card fingerprinting, payment confirmation, and live leaderboard updates through `AppContext`, `SubmitBidModal`, `@/lib/api`, and `@/lib/crypto`.

1. **First Steps When Arriving on the Platform:**
   - The user arrives on BidPulse, browses the live leaderboard and categories (`CATEGORIES`), and ensures they have an active session (`user`) with `user.email`.
   - When signed in, the user opens **Submit URL & Pay to Rank** (`SubmitBidModal`, controlled by `isSubmitModalOpen` and `setIsSubmitModalOpen`; renders `null` when closed or unauthenticated).

2. **Why Users Choose BidPulse:**
   - **Instant Leaderboard Placement:** Once payment is confirmed, the listing updates immediately and refreshes on the live leaderboard (`refreshListings()`).
   - **Transparent Top-Spot Bidding:** Users can set a custom bid (`>= $10`) or use **Claim #1 Daily Spot** (`recommendedTopBid = Math.max(10, topDailySpend + 5)`) to target the top spot.
   - **Extra Product & Founder Context:** Users can include a promo code, discount label, and X handle alongside their product or deal URL.
   - **Card Fingerprinting & Immediate Wipe:** Card input is hashed into a SHA-256 fingerprint (`cardHash`) with `last4` via `generateCardSha256Hash`, raw card input is cleared from state (`setCardNumber("")`), and only `cardHash` and `cardLast4` are stored in local payment logs (`addPaymentLog`).

3. **What the User Provides (Inputs):**
   - **Required:** Product/Deal URL (`url`), Category (`category`, excluding `'all'`), Product Title (`title`), Short Tagline (`tagline`), Bid Amount in USD (`amountUsd`, default `$15`, minimum `$10`, step `1`), and Card Number (`cardNumber`, `13–19` digits).
   - **Optional:** Promo Code (`promoCode`), Discount Label (`promoDiscount`), and X Handle (`founderX`).

4. **How Bidding Works:**
   - The frontend reads `topDailySpend` from `listings[0]?.daily_spent` and calculates `recommendedTopBid = Math.max(10, topDailySpend + 5)`.
   - The user can enter any bid amount of at least `$10` USD or toggle **Claim #1 Daily Spot** (`handleToggleTopSpot`), which sets `amountUsd` to `recommendedTopBid` whenever `amountUsd < recommendedTopBid`.

5. **Client-Side Validation:**
   - Submitting the form (`handlePayAndRank`) prevents default submission, clears prior `error` and `statusMessage` values, and checks:
     - `title.trim()`, `tagline.trim()`, and `url.trim()` (`cleanUrl`) are non-empty.
     - `cleanUrl` starts with `https://` or `http://`.
     - `amountUsd` is at least `10`.
     - Numeric digits (`cardNumber.replace(/\D/g, "")`) have a length between `13` and `19`.

6. **SHA-256 Card Fingerprinting & Raw Card Wipe:**
   - After validation passes, `setSubmitting(true)` disables duplicate submits and `statusMessage` shows `"Generating secure SHA-256 card fingerprint..."`.
   - `generateCardSha256Hash(cardNumber)` produces `{ cardHash, last4 }`, and `setCardNumber("")` immediately clears the raw card number from state.

7. **Checkout Order & Payment Confirmation:**
   - `statusMessage` updates to `"Creating bid order..."`, and `createBidCheckout(...)` submits `title`, `tagline`, `url`, `category`, optional trimmed `promo_code`, `promo_discount`, and `founder_x_handle`, `founder_email: user.email`, `amount_usd: Number(amountUsd)`, and `claim_top_spot: claimTopSpot` to get `gateway_order_id`.
   - `statusMessage` updates to `"Confirming payment & updating live rank..."`, and `confirmSandboxPayment(checkout.gateway_order_id)` confirms the payment and returns `updatedListing`.

8. **What the User Gets:**
   - A submitted product/deal listing with confirmed sandbox payment.
   - Immediate leaderboard placement and highlight tracking (`newlyPaidListingId`) after `refreshListings()` completes.
   - A local payment history entry (`addPaymentLog`) containing `cardHash` and `cardLast4` (never the raw card number) plus listing and payment details.

9. **What the User Can See:**
   - Active posting email (`user.email`) and instant placement info in the modal header.
   - Minimum bid (`$10`) and dynamic Top `#1` target (`recommendedTopBid`) in the bid section.
   - Live processing status messages while fingerprinting, creating checkout, and confirming payment, or clear error text if validation/API calls fail.
   - Refreshed live leaderboard entries and saved payment log records (`cardHash`, `cardLast4`, amount, listing info).

10. **Error Handling, Reset & Modal Close:**
    - If an error occurs, `setCardNumber("")` clears card input and `error` displays the message.
    - On success, form fields (`title`, `tagline`, `url`, `promoCode`, `promoDiscount`, `founderX`, and `claimTopSpot`) reset and `setIsSubmitModalOpen(false)` closes the modal.
    - The `finally` block always sets `submitting` to `false` and clears `statusMessage`.