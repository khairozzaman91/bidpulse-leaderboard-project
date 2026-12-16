"use client";

import React from "react";
import FilterBar from "@/components/layout/FilterBar";
import LeaderboardList from "@/components/leaderboard/LeaderboardList";
import { useApp } from "@/context/AppContext";
import { Sparkles } from "lucide-react";

export default function HomePage() {
  const { board, category, openSubmitFlow } = useApp();

  const boardLabel =
    board === "weekly"
      ? "Weekly Leaderboard"
      : board === "all_time"
        ? "All-Time Leaderboard"
        : "Today's Live Leaderboard";

  return (
    <div>
      {/* Secondary Bar: Daily / Weekly / All-Time + Categories */}
      <FilterBar />

      <div className="mx-auto max-w-6xl px-4 py-6">
        {/* Compact Ice Hero Strip */}
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-sky-100 bg-gradient-to-r from-white via-sky-50/70 to-cyan-50/60 p-5 shadow-2xs sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/80 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-800">
              <Sparkles className="h-3 w-3 text-sky-600" />
              <span>Instant Pay-to-Rank</span>
            </div>
            <h1 className="mt-1.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {boardLabel}
              {category !== "all" && (
                <span className="ml-2 text-sky-600">· {category.toUpperCase()}</span>
              )}
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Transparent USD bidding puts your launch in front of real buyers immediately.
            </p>
          </div>

          <button
            type="button"
            onClick={openSubmitFlow}
            className="shrink-0 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-sky-200 transition hover:from-sky-600 hover:to-cyan-600 hover:shadow-md cursor-pointer"
          >
            Bid &amp; Claim Rank
          </button>
        </div>

        {/* Ranked Product List */}
        <LeaderboardList />
      </div>
    </div>
  );
}