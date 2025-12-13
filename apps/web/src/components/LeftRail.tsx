"use client";
const items = [
  { key: "places", label: "Places", icon: "📍" },
  { key: "layers", label: "Layers", icon: "🗺️" },
  { key: "weather", label: "Weather", icon: "🌤️" },
  { key: "social", label: "Social", icon: "👥" },
  { key: "time", label: "Time", icon: "⏱️" }
];

export function LeftRail(props: { active: string; onSelect: (k: string) => void }) {
  return (
    <div className="fixed left-4 top-24 z-40 flex flex-col gap-2">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => props.onSelect(it.key)}
          className={[
            "glass flex h-11 w-11 items-center justify-center rounded-xl shadow-lg ring-1 ring-white/10",
            props.active === it.key ? "bg-white/10" : "hover:bg-white/5"
          ].join(" ")}
          title={it.label}
        >
          <span className="text-lg">{it.icon}</span>
        </button>
      ))}
    </div>
  );
}
