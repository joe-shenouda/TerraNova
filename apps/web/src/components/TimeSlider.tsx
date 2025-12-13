"use client";
export function TimeSlider(props: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const min = props.min ?? 1900;
  const max = props.max ?? 2100;
  return (
    <div className="glass fixed bottom-4 left-20 right-4 z-40 rounded-xl px-4 py-3 shadow-xl">
      <div className="mb-2 flex items-center justify-between text-xs text-white/70">
        <span>Temporal Dimension (MVP): {props.value}</span>
        <span className="text-white/50">Reconstruction + projections: stub</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="w-full accent-terra-blue"
      />
      <div className="mt-2 flex justify-between text-[11px] text-white/50">
        {[1900, 1950, 2000, 2024, 2050, 2100].map((t) => <span key={t}>{t}</span>)}
      </div>
    </div>
  );
}
