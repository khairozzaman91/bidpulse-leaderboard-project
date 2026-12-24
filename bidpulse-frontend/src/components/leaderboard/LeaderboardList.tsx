"use client";

import React, { useMemo } from "react";
import { useApp } from "@/context/AppContext";
import ListingCard from "./ListingCard";
import { Sparkles, SearchX, RotateCcw } from "lucide-react";

export default function LeaderboardList() {
  const {
    listings,
    loadingListings,
    listingsError,
    refreshListings,
    board,
    searchQuery,
    newlyPaidListingId,
    openSubmitFlow,
  } = useApp();

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.promo_code && item.promo_code.toLowerCase().includes(q))
    );
  }, [listings, searchQuery]);

  if (loadingListings) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-2xl border border-sky-100 bg-white/80 p-5"
          />
        ))}
      </div>
    );
  }

  if (listingsError) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-12 text-center">
        <h3 className="text-base font-bold text-rose-900">
          Failed to load leaderboard
        </h3>
        <p className="mt-1 max-w-md text-sm text-rose-700">{listingsError}</p>
        <button
          type="button"
          onClick={() => {
            void refreshListings();
          }}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  if (filteredListings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-sky-100 bg-white px-6 py-14 text-center shadow-2xs">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-500">
          <SearchX className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">
          No ranked products found
        </h3>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          {searchQuery
            ? `No active listings matched "${searchQuery}". Try another keyword or clear search.`
            : "Be the first founder to place a bid and claim the #1 spot on this board."}
        </p>
        <button
          type="button"
          onClick={openSubmitFlow}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-sky-600 hover:to-cyan-600 cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          <span>Place First Bid</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {filteredListings.map((item, idx) => (
        <ListingCard
          key={item.id}
          listing={item}
          rank={idx + 1}
          board={board}
          isNewlyPaid={newlyPaidListingId === item.id}
        />
      ))}
    </div>
  );
}