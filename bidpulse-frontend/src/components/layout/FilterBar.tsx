"use client";

import React from "react";
import { useApp } from "@/context/AppContext";
import { BoardType } from "@/types/bidpulse";
import { Flame, Calendar, Trophy } from "lucide-react";

const BOARDS: { id: BoardType; label: string; icon: React.ReactNode }[] = [
  { id: "daily", label: "Daily", icon: <Flame className="h-3.5 w-3.5" /> },
  { id: "weekly", label: "Weekly", icon: <Calendar className="h-3.5 w-3.5" /> },
  {
    id: "all_time",
    label: "All-Time",
    icon: <Trophy className="h-3.5 w-3.5" />,
  },
];

export const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "ai-agents", label: "AI" },
  { id: "saas", label: "SaaS" },
  { id: "dev-tools", label: "Dev Tools" },
  { id: "marketing-seo", label: "Marketing & SEO" },
  { id: "design", label: "Design" },
  { id: "productivity", label: "Productivity" },
];

export default function FilterBar() {
  const { board, setBoard, category, setCategory } = useApp();

  return (
    <div className="border-b border-sky-100/90 bg-[#F8FBFD]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        {/* Left: Daily / Weekly / All-Time Switcher */}
        <div className="flex items-center gap-1 rounded-xl border border-sky-100 bg-white p-1 shadow-2xs">
          {BOARDS.map((b) => {
            const active = board === b.id;
            return (
              <button
                key={b.id}
                onClick={() => setBoard(b.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-xs"
                    : "text-slate-600 hover:bg-sky-50 hover:text-sky-700"
                }`}
              >
                {b.icon}
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "border border-sky-400 bg-sky-100/80 text-sky-900 shadow-2xs"
                    : "border border-slate-200/80 bg-white text-slate-600 hover:border-sky-300 hover:bg-sky-50/70 hover:text-sky-700"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}