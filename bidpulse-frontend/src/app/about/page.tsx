import React from "react";
import Link from "next/link";
import { ShieldCheck, Zap, Trophy, ArrowLeft } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 hover:text-sky-700"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Leaderboard</span>
      </Link>

      <div className="rounded-2xl border border-sky-100 bg-white p-6 sm:p-8 shadow-2xs">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          About <span className="text-sky-500">bidpulse</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          <strong>bidpulse</strong> is a live Pay-to-Rank product launch and deal discovery board. Instead of opaque algorithms, founders place transparent USD bids to rank immediately across Daily, Weekly, and All-Time leaderboards.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-4">
            <Zap className="h-5 w-5 text-sky-600" />
            <h2 className="mt-2 text-sm font-bold text-slate-900">
              Instant Live Rank
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Once payment confirms, your product appears at its earned rank immediately with automatic preview metadata.
            </p>
          </div>

          <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-4">
            <Trophy className="h-5 w-5 text-sky-600" />
            <h2 className="mt-2 text-sm font-bold text-slate-900">
              Fair Tie-Breakers
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Rankings sort by total USD spend for the selected window. If two bids tie, the earlier bid holds the higher rank.
            </p>
          </div>

          <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-4">
            <ShieldCheck className="h-5 w-5 text-sky-600" />
            <h2 className="mt-2 text-sm font-bold text-slate-900">
              SHA-256 Card Privacy
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Raw card numbers are never stored. Only a salted SHA-256 fingerprint is saved for payment verification.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}