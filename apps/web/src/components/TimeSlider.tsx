"use client";
import { formatUtcMinutes } from "../lib/imagery";

export function TimeSlider(props: {
  utcMinutes: number;
  playing: boolean;
  onChange: (minutes: number) => void;
  onTogglePlay: () => void;
  onSetNow: () => void;
}) {
  return (
    <div className="glass fixed bottom-3 left-4 right-4 z-40 flex flex-wrap items-center gap-3 rounded-xl px-4 py-2.5 shadow-2xl ring-1 ring-white/10">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={props.onTogglePlay}
          aria-label={props.playing ? "Pause sunlight sweep" : "Play sunlight sweep"}
          title={props.playing ? "Pause sunlight sweep" : "Animate day/night terminator"}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/20 text-xs text-sky-200 ring-1 ring-sky-400/40 transition hover:bg-sky-500/35"
        >
          {props.playing ? "❚❚" : "▶"}
        </button>
        <div className="min-w-[88px]">
          <div className="text-[10px] uppercase tracking-wider text-white/50">Solar Time</div>
          <div className="font-mono text-xs font-semibold text-white">{formatUtcMinutes(props.utcMinutes)}</div>
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        <input
          type="range"
          min={0}
          max={1439}
          step={5}
          value={props.utcMinutes}
          aria-label="Solar UTC time of day"
          onChange={(e) => props.onChange(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer accent-sky-400"
        />
        <div className="mt-1 flex justify-between font-mono text-[10px] text-white/45">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>24:00</span>
        </div>
      </div>

      <button
        type="button"
        onClick={props.onSetNow}
        className="rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-white/80 ring-1 ring-white/10 transition hover:bg-white/15 hover:text-white"
      >
        Live Now
      </button>
    </div>
  );
}
