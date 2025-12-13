"use client";
import { useState } from "react";

export function TopBar(props: { onSearch: (q: string) => void }) {
  const [q, setQ] = useState("");
  return (
    <div className="glass fixed left-4 right-4 top-4 z-50 flex items-center gap-3 rounded-xl px-4 py-3 shadow-xl">
      <div className="flex items-center gap-2 font-semibold tracking-wide">
        <span className="text-xl">🌍</span>
        <span>Terra Nova</span>
        <span className="text-xs text-white/60">MVP</span>
      </div>

      <div className="mx-3 hidden h-6 w-px bg-white/10 md:block" />

      <div className="flex flex-1 items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search places, coordinates…"
          className="w-full rounded-lg bg-white/5 px-3 py-2 text-sm outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-terra-blue"
        />
        <button
          onClick={() => props.onSearch(q)}
          className="rounded-lg bg-terra-blue px-3 py-2 text-sm font-medium text-white hover:opacity-95"
        >
          Search
        </button>
      </div>
    </div>
  );
}
