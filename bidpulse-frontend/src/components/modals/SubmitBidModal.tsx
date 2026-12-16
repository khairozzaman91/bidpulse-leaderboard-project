"use client";

import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { CATEGORIES } from "@/components/layout/FilterBar";
import { createBidCheckout, confirmSandboxPayment } from "@/lib/api";
import { generateCardSha256Hash } from "@/lib/crypto";
import {
  X,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Globe,
  Crown,
} from "lucide-react";

const SELECTABLE_CATEGORIES = CATEGORIES.filter((c) => c.id !== "all");

export default function SubmitBidModal() {
  const {
    user,
    isSubmitModalOpen,
    setIsSubmitModalOpen,
    refreshListings,
    setNewlyPaidListingId,
    addPaymentLog,
    listings,
  } = useApp();

  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState(
    SELECTABLE_CATEGORIES[0]?.id || "ai-agents"
  );
  const [promoCode, setPromoCode] = useState("");
  const [promoDiscount, setPromoDiscount] = useState("");
  const [founderX, setFounderX] = useState("");
  const [amountUsd, setAmountUsd] = useState<number>(15);
  const [claimTopSpot, setClaimTopSpot] = useState<boolean>(false);
  const [cardNumber, setCardNumber] = useState<string>("");

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  if (!isSubmitModalOpen || !user) return null;

  const topDailySpend = listings.length > 0 ? listings[0].daily_spent || 0 : 0;
  const recommendedTopBid = Math.max(10, topDailySpend + 5);

  const handleToggleTopSpot = (checked: boolean) => {
    setClaimTopSpot(checked);
    if (checked && amountUsd < recommendedTopBid) {
      setAmountUsd(recommendedTopBid);
    }
  };

  const handlePayAndRank = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setStatusMessage("");

    const cleanUrl = url.trim();
    const digitsOnly = cardNumber.replace(/\D/g, "");

    if (!title.trim() || !tagline.trim() || !cleanUrl) {
      setError("Please fill in product title, tagline, and URL.");
      return;
    }

    if (!cleanUrl.startsWith("https://") && !cleanUrl.startsWith("http://")) {
      setError("URL must start with https:// or http://");
      return;
    }

    if (amountUsd < 10) {
      setError("Current minimum bid is $10 USD.");
      return;
    }

    if (digitsOnly.length < 13 || digitsOnly.length > 19) {
      setError("Please enter a valid card number (13–19 digits).");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Generate salted SHA-256 hash & wipe raw card input immediately
      setStatusMessage("Generating secure SHA-256 card fingerprint...");
      const { cardHash, last4 } = await generateCardSha256Hash(cardNumber);
      setCardNumber("");

      // 2. Create checkout order in Go backend
      setStatusMessage("Creating bid order...");
      const checkout = await createBidCheckout({
        title: title.trim(),
        tagline: tagline.trim(),
        url: cleanUrl,
        category,
        promo_code: promoCode.trim() || undefined,
        promo_discount: promoDiscount.trim() || undefined,
        founder_x_handle: founderX.trim() || undefined,
        founder_email: user.email,
        amount_usd: Number(amountUsd),
        claim_top_spot: claimTopSpot,
      });

      // 3. Confirm payment & atomically rank listing
      setStatusMessage("Confirming payment & updating live rank...");
      const updatedListing = await confirmSandboxPayment(
        checkout.gateway_order_id
      );

      // 4. Store only SHA-256 card hash & last4 in local user payment history
      addPaymentLog({
        listingId: updatedListing.id,
        listingTitle: updatedListing.title,
        url: updatedListing.url,
        category: updatedListing.category,
        amountUsd: Number(amountUsd),
        cardHash,
        cardLast4: last4,
        paidAt: new Date().toISOString(),
      });

      // 5. Highlight newly ranked item & refresh leaderboard immediately
      setNewlyPaidListingId(updatedListing.id);
      await refreshListings();

      // Reset form & close modal
      setTitle("");
      setTagline("");
      setUrl("");
      setPromoCode("");
      setPromoDiscount("");
      setFounderX("");
      setClaimTopSpot(false);
      setIsSubmitModalOpen(false);
    } catch (err: unknown) {
      setCardNumber("");
      setError(
        err instanceof Error ? err.message : "Failed to complete bid payment."
      );
    } finally {
      setSubmitting(false);
      setStatusMessage("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-4 lg:p-3 backdrop-blur-xs overflow-y-auto">
      <div className="my-4 sm:my-6 lg:my-3 w-full max-w-md sm:max-w-lg lg:max-w-[460px] rounded-2xl lg:rounded-xl border border-sky-100 bg-white p-4 sm:p-5 lg:p-4 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 lg:pb-2.5">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg lg:text-base font-extrabold text-slate-900">
              Submit URL &amp; Pay to Rank
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">
              Posting as{" "}
              <span className="font-semibold text-sky-700">{user.email}</span>{" "}
              · Instant leaderboard placement
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSubmitModalOpen(false)}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        <form
          onSubmit={handlePayAndRank}
          className="mt-3 lg:mt-2.5 space-y-3 lg:space-y-2.5"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {statusMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800">
              <Sparkles className="h-4 w-4 animate-spin text-sky-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Product URL & Category */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:gap-2">
            <div className="min-w-0 sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Product / Deal URL *
              </label>
              <div className="relative">
                <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://yourproduct.com"
                  className="w-full min-w-0 rounded-xl lg:rounded-lg border border-slate-200 bg-slate-50/70 py-2 lg:py-1.5 pl-9 pr-3 text-xs sm:text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-w-0 rounded-xl lg:rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2 lg:py-1.5 text-xs sm:text-sm font-medium text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              >
                {SELECTABLE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title & Tagline */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Product Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. ShipPulse API"
              className="w-full min-w-0 rounded-xl lg:rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 lg:py-1.5 text-xs sm:text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Short Tagline *
            </label>
            <input
              type="text"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="One crisp sentence explaining what it does"
              className="w-full min-w-0 rounded-xl lg:rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 lg:py-1.5 text-xs sm:text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>

          {/* Optional Promo & X Handle */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:gap-2">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Promo Code
              </label>
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="PULSE20"
                className="w-full min-w-0 rounded-xl lg:rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 lg:py-1.5 text-xs sm:text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Discount Label
              </label>
              <input
                type="text"
                value={promoDiscount}
                onChange={(e) => setPromoDiscount(e.target.value)}
                placeholder="20% OFF"
                className="w-full min-w-0 rounded-xl lg:rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 lg:py-1.5 text-xs sm:text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                X Handle
              </label>
              <input
                type="text"
                value={founderX}
                onChange={(e) => setFounderX(e.target.value)}
                placeholder="@yourhandle"
                className="w-full min-w-0 rounded-xl lg:rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 lg:py-1.5 text-xs sm:text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>

          {/* Bid Amount & Claim #1 Spot */}
          <div className="rounded-2xl lg:rounded-xl border border-sky-100 bg-sky-50/50 p-3 lg:p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <label className="block text-xs font-bold text-slate-800">
                  Bid Amount (USD) *
                </label>
                <span className="text-[11px] text-slate-500">
                  Min $10 · Top #1 target: ${recommendedTopBid}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs sm:text-sm font-extrabold text-slate-700">
                  $
                </span>
                <input
                  type="number"
                  min={10}
                  step={1}
                  required
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(Number(e.target.value))}
                  className="w-24 rounded-xl lg:rounded-lg border border-sky-200 bg-white px-2.5 py-1 lg:py-1 text-xs sm:text-sm font-extrabold text-slate-900 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>

            <label className="mt-2 lg:mt-1.5 flex items-center gap-2 text-xs font-semibold text-sky-900 cursor-pointer">
              <input
                type="checkbox"
                checked={claimTopSpot}
                onChange={(e) => handleToggleTopSpot(e.target.checked)}
                className="h-4 w-4 rounded border-sky-300 text-sky-600 focus:ring-sky-400 shrink-0"
              />
              <Crown className="h-3.5 w-3.5 text-sky-600 shrink-0" />
              <span>Claim #1 Daily Spot (sets bid to ${recommendedTopBid})</span>
            </label>
          </div>

          {/* Card Input (Hashed with SHA-256; Raw Card Never Saved) */}
          <div className="rounded-2xl lg:rounded-xl border border-slate-200 bg-slate-50/60 p-3 lg:p-2.5">
            <div className="mb-1.5 lg:mb-1 flex flex-wrap items-center justify-between gap-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <CreditCard className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-sky-600 shrink-0" />
                <span>Card Number (13–19 digits) *</span>
              </label>
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                SHA-256 Fingerprinted · Raw Card Not Saved
              </span>
            </div>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              required
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="4242 •••• •••• 4242"
              className="w-full min-w-0 rounded-xl lg:rounded-lg border border-slate-200 bg-white px-3 py-2 lg:py-1.5 text-xs sm:text-sm tracking-wider text-slate-900 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>

          {/* Submit & Pay Button */}
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl lg:rounded-lg bg-gradient-to-r from-sky-500 to-cyan-500 py-2.5 lg:py-2 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-sky-200 transition hover:from-sky-600 hover:to-cyan-600 disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              {submitting
                ? "Processing Payment..."
                : `Pay $${amountUsd} & Rank Immediately`}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}