"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import {
  Search,
  Sparkles,
  Users,
  UserCircle2,
  PlusCircle,
  Info,
} from "lucide-react";

export default function Navbar() {
  const {
    user,
    todayVisitors,
    searchQuery,
    setSearchQuery,
    openSubmitFlow,
    setIsAuthModalOpen,
  } = useApp();

  return (
    <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* Left: Brand Name + Today's Visitors Count Only */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-500 text-white shadow-sm shadow-sky-200 transition group-hover:scale-105">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              bid<span className="text-sky-500">pulse</span>
            </span>
          </Link>

          <div
            title="Live visitors today"
            className="flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-sky-50/80 px-3 py-1 text-xs font-semibold text-sky-800"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-500" />
            <Users className="h-3.5 w-3.5 text-sky-600" />
            <span>Today: {todayVisitors}</span>
          </div>
        </div>

        {/* Center: Search Option */}
        <div className="order-3 w-full md:order-2 md:max-w-xs lg:max-w-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, deals, or tags..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>
        </div>

        {/* Right: About, Submit & Pay, Profile */}
        <div className="order-2 flex items-center gap-2 md:order-3">
          <Link
            href="/about"
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"
          >
            <Info className="h-4 w-4" />
            <span className="hidden sm:inline">About</span>
          </Link>

          <button
            onClick={openSubmitFlow}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-sky-200 transition hover:from-sky-600 hover:to-cyan-600 hover:shadow-md cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Submit &amp; Bid</span>
          </button>

          {user ? (
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-sm font-semibold text-sky-900 transition hover:border-sky-400 hover:bg-sky-100/70"
            >
              <UserCircle2 className="h-4 w-4 text-sky-600" />
              <span className="max-w-[100px] truncate">{user.name}</span>
            </Link>
          ) : (
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 cursor-pointer"
            >
              <UserCircle2 className="h-4 w-4 text-slate-500" />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}