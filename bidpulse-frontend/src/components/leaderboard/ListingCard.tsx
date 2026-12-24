"use client";

import React, { useState } from "react";
import { BoardType, Listing } from "@/types/bidpulse";
import { boostListing, trackListingClick } from "@/lib/api";
import {
  ArrowUpCircle,
  ExternalLink,
  Tag,
  Check,
  Copy,
  MousePointerClick,
  Sparkles,
  Crown,
} from "lucide-react";

interface ListingCardProps {
  listing: Listing;
  rank: number;
  board: BoardType;
  isNewlyPaid: boolean;
}

function getSpendByBoard(listing: Listing, board: BoardType): number {
  if (board === "weekly") return listing.weekly_spent;
  if (board === "all_time") return listing.all_time_spent;
  return listing.daily_spent;
}

export default function ListingCard({
  listing,
  rank,
  board,
  isNewlyPaid,
}: ListingCardProps) {
  const [boostCount, setBoostCount] = useState<number>(listing.boost_count);
  const [clicksCount, setClicksCount] = useState<number>(listing.clicks_count);
  const [boosting, setBoosting] = useState<boolean>(false);
  const [boostedToday, setBoostedToday] = useState<boolean>(false);
  const [boostError, setBoostError] = useState<string>("");
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);

  const spendAmount = getSpendByBoard(listing, board);

  const handleBoost = async () => {
    if (boosting || boostedToday) return;
    setBoosting(true);
    setBoostError("");
    try {
      const res = await boostListing(listing.id);
      if (typeof res?.boost_count === "number") {
        setBoostCount(res.boost_count);
      } else {
        setBoostCount((prev) => prev + 1);
      }
      setBoostedToday(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not boost right now";
      if (message.toLowerCase().includes("already boosted")) {
        setBoostedToday(true);
      }
      setBoostError(message);
    } finally {
      setBoosting(false);
    }
  };

  const handleOutboundClick = async () => {
    setClicksCount((prev) => prev + 1);
    await trackListingClick(listing.id);
  };

  const handleCopyPromo = async () => {
    if (!listing.promo_code) return;
    try {
      await navigator.clipboard.writeText(listing.promo_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <article
      className={`group relative rounded-2xl border p-4 sm:p-5 transition-all duration-200 ${
        isNewlyPaid
          ? "border-sky-400 bg-gradient-to-r from-sky-50 via-cyan-50/60 to-white ring-2 ring-sky-400/80 shadow-md shadow-sky-200/70"
          : "border-sky-100 bg-white hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-lg hover:shadow-sky-100/80"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Rank + Thumbnail + Info */}
        <div className="flex items-start gap-3.5 sm:items-center">
          {/* Rank Badge */}
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
              rank === 1
                ? "bg-gradient-to-br from-sky-500 to-cyan-500 text-white shadow-sm shadow-sky-200"
                : rank === 2
                  ? "bg-sky-100 text-sky-800 border border-sky-200"
                  : rank === 3
                    ? "bg-cyan-50 text-cyan-800 border border-cyan-200"
                    : "bg-slate-100 text-slate-700"
            }`}
          >
            {rank === 1 ? <Crown className="h-4 w-4" /> : `#${rank}`}
          </div>

          {/* Product Preview Image */}
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-sky-100 bg-sky-50/60">
            {listing.preview_image_url && !imgError ? (
              <img
                src={listing.preview_image_url}
                alt={listing.title}
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-lg font-bold text-sky-600">
                {listing.title.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          {/* Title, Tagline, Badges */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={listing.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOutboundClick}
                className="inline-flex items-center gap-1 text-base font-bold text-slate-900 transition group-hover:text-sky-600"
              >
                <span className="truncate">{listing.title}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-sky-500" />
              </a>

              <span className="rounded-full border border-sky-200/80 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-700">
                {listing.category}
              </span>

              {isNewlyPaid && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-sky-500 to-cyan-500 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs">
                  <Sparkles className="h-3 w-3" />
                  Ranked Live
                </span>
              )}
            </div>

            <p className="mt-1 line-clamp-2 text-sm text-slate-600">
              {listing.tagline}
            </p>

            {/* Promo Code + Click Count + Founder Handle */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
              {listing.promo_code && (
                <button
                  type="button"
                  onClick={handleCopyPromo}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-sky-300 bg-sky-50/80 px-2.5 py-1 font-semibold text-sky-800 transition hover:border-sky-500 hover:bg-sky-100 cursor-pointer"
                >
                  <Tag className="h-3 w-3 text-sky-600" />
                  <span>{listing.promo_code}</span>
                  {listing.promo_discount && (
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-cyan-700">
                      {listing.promo_discount}
                    </span>
                  )}
                  {copiedCode ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3 text-sky-500" />
                  )}
                </button>
              )}

              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100/90 px-2 py-1 font-medium text-slate-600">
                <MousePointerClick className="h-3.5 w-3.5 text-sky-500" />
                {clicksCount} clicks
              </span>

              {listing.founder_x_handle && (
                <span className="text-slate-400">
                  @{listing.founder_x_handle.replace(/^@/, "")}
                </span>
              )}
            </div>

            {boostError && (
              <p className="mt-2 text-xs font-semibold text-rose-600">
                {boostError}
              </p>
            )}
          </div>
        </div>

        {/* Right: Bid Spend + Free Boost Action */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
          <div className="text-left sm:text-right">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Bid Spend
            </div>
            <div className="text-lg font-extrabold text-slate-900">
              ${spendAmount.toLocaleString()}
            </div>
          </div>

          <button
            type="button"
            onClick={handleBoost}
            disabled={boosting || boostedToday}
            className={`flex min-w-[74px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
              boostedToday
                ? "border-sky-300 bg-sky-100/80 text-sky-800"
                : "border-sky-200 bg-sky-50/70 text-sky-700 hover:border-sky-400 hover:bg-sky-100"
            }`}
          >
            <ArrowUpCircle className="mb-0.5 h-4 w-4 text-sky-600" />
            <span>{boostCount}</span>
          </button>
        </div>
      </div>
    </article>
  );
}