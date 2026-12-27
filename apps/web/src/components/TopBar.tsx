"use client";
import { useState, type FormEvent } from "react";
import { BASEMAPS, type BasemapId } from "../lib/imagery";

export function TopBar(props: {
  basemap: BasemapId;
  onBasemapChange: (id: BasemapId) => void;
  onSearch: (q: string) => void;
  onOpenExplore: () => void;
}) {
  const [q, setQ] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    props.onSearch(q);
  }

  return (
    <header className="glass fixed left-4 right-4 top-3 z-50 flex flex-wrap items-center gap-2.5 rounded-2xl px-4 py-2.5 shadow-2xl ring-1 ring-white/10">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 text-sm font-bold text-white shadow-md">
          TN
        </div>
        <div>
          <div className="text-sm font-semibold leading-tight tracking-wide text-white">
            Terra Nova
          </div>
          <div className="text-[10px] font-medium uppercase tracking-widest text-sky-300/80">
            3D Earth Studio
          </div>
        </div>
      </div>

      <div className="mx-1 hidden h-6 w-px bg-white/10 lg:block" />

      <form onSubmit={handleSubmit} className="flex min-w-[200px] flex-1 items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Fly anywhere: city, landmark, or lat, lon…"
          aria-label="Search places or coordinates"
          className="w-full rounded-xl bg-white/5 px-3.5 py-2 text-sm text-white placeholder-white/45 outline-none ring-1 ring-white/10 transition focus:bg-white/10 focus:ring-2 focus:ring-sky-400"
        />
        <button
          type="submit"
          className="rounded-xl bg-sky-500 px-3.5 py-2 text-sm font-medium text-slate-950 shadow-sm transition hover:bg-sky-400"
        >
          Fly To
        </button>
      </form>

      <div className="hidden items-center gap-1 rounded-xl bg-black/25 p-1 ring-1 ring-white/10 xl:flex" role="group" aria-label="Basemap style">
        {BASEMAPS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => props.onBasemapChange(b.id)}
            aria-pressed={props.basemap === b.id}
            className={[
              "rounded-lg px-2.5 py-1 text-xs font-medium transition",
              props.basemap === b.id
                ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/40"
                : "text-white/65 hover:bg-white/5 hover:text-white",
            ].join(" ")}
          >
            {b.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={props.onOpenExplore}
        className="hidden rounded-xl bg-white/5 px-3 py-2 text-xs font-medium text-white/90 ring-1 ring-white/15 transition hover:bg-white/15 md:inline-flex"
      >
        Explore 3D
      </button>
    </header>
  );
}
