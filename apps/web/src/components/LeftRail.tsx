"use client";
import type { ReactNode } from "react";

interface NavItem {
  key: string;
  label: string;
  icon: ReactNode;
}

const ITEMS: NavItem[] = [
  {
    key: "explore",
    label: "Explore 3D Showcase",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9" />
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
      </svg>
    ),
  },
  {
    key: "places",
    label: "Places & Search",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
        <circle cx="12" cy="11" r="2.2" />
      </svg>
    ),
  },
  {
    key: "layers",
    label: "Basemaps & 3D Layers",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polygon points="12 3 21 8 12 13 3 8 12 3" />
        <polyline points="3 12.5 12 17.5 21 12.5" />
        <polyline points="3 17 12 22 21 17" />
      </svg>
    ),
  },
  {
    key: "weather",
    label: "Live Weather",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    ),
  },
  {
    key: "time",
    label: "Solar & Day/Night",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15.5 14" />
      </svg>
    ),
  },
];

export function LeftRail(props: { active: string; panelOpen: boolean; onSelect: (k: string) => void }) {
  return (
    <div className="fixed left-4 top-20 z-40 flex flex-col gap-2" role="navigation" aria-label="Inspector sections">
      {ITEMS.map((it) => {
        const selected = props.panelOpen && props.active === it.key;
        return (
          <button
            key={it.key}
            type="button"
            onClick={() => props.onSelect(it.key)}
            aria-label={it.label}
            aria-pressed={selected}
            title={it.label}
            className={[
              "glass flex h-11 w-11 items-center justify-center rounded-xl shadow-lg ring-1 transition",
              selected
                ? "bg-sky-500/25 text-sky-200 ring-sky-400/50"
                : "text-white/80 ring-white/10 hover:bg-white/10 hover:text-white",
            ].join(" ")}
          >
            {it.icon}
          </button>
        );
      })}
    </div>
  );
}
