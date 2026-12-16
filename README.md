## Project Overview

**BidPulse** is a live bid-to-rank product and deal leaderboard built with a **Next.js (App Router), TypeScript, and Tailwind CSS** frontend paired with a **Go** backend[cite: 1]. Founders and makers can submit a product or deal URL, place a bid for placement (including a `#1` daily spot bid helper), attach optional promo/discount badges and social handles, and see the live board update right after payment confirmation[cite: 1].

### Key Capabilities
- **Live Bid-to-Rank Leaderboard:** Displays ranked listings with `Daily`, `Weekly`, and `All-Time` timeframe switches alongside category filters (`All`, `AI`, `SaaS`, `Dev Tools`, `Design`, `Mobile App`) and live bid spend visibility[cite: 1].
- **Submission & Bid Workflow:** Guided modal flow (`SubmitBidModal` + `AppContext`) that calculates a recommended top spot bid, validates inputs on the client, generates a SHA-256 card fingerprint via `@/lib/crypto` while immediately clearing raw card numbers from state, creates a checkout order, confirms sandbox payment, logs a local payment audit entry (`cardHash` and `cardLast4` only), and refreshes the live leaderboard while highlighting newly paid listings.
- **Backend & Architecture Separation:** Decouples the interactive Next.js App Router frontend from a Go backend responsible for handling listings, bid state, and payment confirmation flows, keeping client state clean and predictable[cite: 1].

### Tech Stack
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, custom context/state management, SHA-256 client crypto utility
- **Backend:** Go (Golang)
- **Tooling & Workflow:** Git, GitHub, PowerShell, modular architecture
