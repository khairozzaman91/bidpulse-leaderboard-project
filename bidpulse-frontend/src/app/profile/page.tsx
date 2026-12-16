"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { fetchLeaderboard } from "@/lib/api";
import { Listing } from "@/types/bidpulse";
import {
  ArrowLeft,
  LogOut,
  MousePointerClick,
  ArrowUpCircle,
  ShieldCheck,
  ExternalLink,
  PlusCircle,
} from "lucide-react";

export default function ProfilePage() {
  const { user, logout, paymentLogs, openSubmitFlow, setIsAuthModalOpen } =
    useApp();
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard("all_time")
      .then((data) => setAllListings(data))
      .catch(() => setAllListings([]))
      .finally(() => setLoading(false));
  }, []);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-sky-100 bg-white p-8 shadow-2xs">
          <h1 className="text-xl font-extrabold text-slate-900">
            Sign in to view your Profile
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Log in to track your live product ranks, visitor clicks, and SHA-256 verified payment receipts.
          </p>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="mt-5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm cursor-pointer"
          >
            Login Now
          </button>
        </div>
      </div>
    );
  }

  // Match founder's listings from live backend rankings
  const myRankedListings = allListings
    .map((item, index) => ({ item, rank: index + 1 }))
    .filter(
      ({ item }) =>
        item.founder_email?.toLowerCase() === user.email.toLowerCase() ||
        paymentLogs.some((log) => log.listingId === item.id)
    );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 hover:text-sky-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Leaderboard</span>
        </Link>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {/* Founder Header Card */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-sky-100 bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{user.name}</h1>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={openSubmitFlow}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Submit New Bid</span>
        </button>
      </div>

      {/* Live Ranked Listings & Visitor Metrics */}
      <section className="mb-8">
        <h2 className="mb-3 text-base font-extrabold text-slate-900">
          Your Ranked Products &amp; Visitor Reach
        </h2>

        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl border border-sky-100 bg-white" />
        ) : myRankedListings.length === 0 ? (
          <div className="rounded-2xl border border-sky-100 bg-white p-6 text-center text-sm text-slate-500">
            You haven&apos;t submitted any active bids yet. Click{" "}
            <strong className="text-sky-600">Submit New Bid</strong> to rank your product.
          </div>
        ) : (
          <div className="space-y-3">
            {myRankedListings.map(({ item, rank }) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-sky-100 bg-white p-4 sm:flex-row sm:items-center hover:border-sky-300 transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-sky-100 px-2.5 py-0.5 text-xs font-extrabold text-sky-800">
                      All-Time #{rank}
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-sky-600"
                    >
                      <span>{item.title}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{item.tagline}</p>
                </div>

                <div className="flex items-center gap-4 text-xs font-bold">
                  <div className="rounded-xl bg-sky-50 px-3 py-2 text-sky-900">
                    <div className="text-[10px] font-medium uppercase text-sky-600">
                      Visitors Gained
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-sm">
                      <MousePointerClick className="h-3.5 w-3.5 text-sky-600" />
                      <span>{item.clicks_count}</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-cyan-50 px-3 py-2 text-cyan-900">
                    <div className="text-[10px] font-medium uppercase text-cyan-600">
                      Free Boosts
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-sm">
                      <ArrowUpCircle className="h-3.5 w-3.5 text-cyan-600" />
                      <span>{item.boost_count}</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-100 px-3 py-2 text-slate-900">
                    <div className="text-[10px] font-medium uppercase text-slate-500">
                      Total Bid
                    </div>
                    <div className="mt-0.5 text-sm">${item.all_time_spent}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SHA-256 Card Payment Audit Log */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <h2 className="text-base font-extrabold text-slate-900">
            SHA-256 Card Payment Fingerprints (No Raw Card Saved)
          </h2>
        </div>

        {paymentLogs.length === 0 ? (
          <div className="rounded-2xl border border-sky-100 bg-white p-5 text-xs text-slate-500">
            No card payment hashes recorded in this browser yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-sky-100 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Card Ref</th>
                  <th className="px-4 py-3">Salted SHA-256 Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paymentLogs.map((log, idx) => (
                  <tr key={idx} className="hover:bg-sky-50/40">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {log.listingTitle}
                    </td>
                    <td className="px-4 py-3 font-bold text-sky-700">
                      ${log.amountUsd}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      •••• {log.cardLast4}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                      {log.cardHash}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}