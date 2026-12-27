"use client";
import { formatAltitude, formatCoordinates } from "../lib/imagery";

export interface TelemetryState {
  cursorLat: number | null;
  cursorLon: number | null;
  altitudeM: number;
  is3D: boolean;
}

export function CameraControls(props: {
  telemetry: TelemetryState;
  orbiting: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleTilt: () => void;
  onToggleOrbit: () => void;
  onResetHome: () => void;
}) {
  return (
    <>
      <div
        className="glass fixed bottom-20 left-4 z-40 hidden items-center gap-3 rounded-xl px-3.5 py-2 text-xs text-white/85 shadow-xl ring-1 ring-white/10 sm:flex"
        aria-label="Live telemetry"
      >
        <span className="font-mono tracking-tight">
          {props.telemetry.cursorLat !== null && props.telemetry.cursorLon !== null
            ? formatCoordinates(props.telemetry.cursorLat, props.telemetry.cursorLon)
            : "Move cursor over globe"}
        </span>
        <span className="h-3.5 w-px bg-white/15" />
        <span className="font-mono text-sky-300">
          ALT {formatAltitude(props.telemetry.altitudeM)}
        </span>
      </div>

      <div
        className="fixed bottom-20 right-4 z-40 flex flex-col gap-1.5"
        role="group"
        aria-label="Globe camera controls"
      >
        <button
          type="button"
          onClick={props.onZoomIn}
          title="Zoom in"
          aria-label="Zoom in"
          className="glass flex h-9 w-9 items-center justify-center rounded-xl text-base font-semibold text-white shadow-lg ring-1 ring-white/15 transition hover:bg-white/15"
        >
          +
        </button>
        <button
          type="button"
          onClick={props.onZoomOut}
          title="Zoom out"
          aria-label="Zoom out"
          className="glass flex h-9 w-9 items-center justify-center rounded-xl text-base font-semibold text-white shadow-lg ring-1 ring-white/15 transition hover:bg-white/15"
        >
          −
        </button>
        <button
          type="button"
          onClick={props.onToggleTilt}
          title={props.telemetry.is3D ? "Switch to top-down 2D view" : "Tilt into 3D perspective"}
          aria-label="Toggle 3D tilt"
          className={[
            "glass flex h-9 w-9 items-center justify-center rounded-xl text-[11px] font-bold tracking-tight shadow-lg ring-1 transition",
            props.telemetry.is3D
              ? "bg-sky-500/25 text-sky-200 ring-sky-400/40"
              : "text-white/85 ring-white/15 hover:bg-white/15",
          ].join(" ")}
        >
          {props.telemetry.is3D ? "3D" : "2D"}
        </button>
        <button
          type="button"
          onClick={props.onToggleOrbit}
          title={props.orbiting ? "Stop cinematic orbit" : "Start cinematic orbit"}
          aria-label="Toggle cinematic orbit"
          aria-pressed={props.orbiting}
          className={[
            "glass flex h-9 w-9 items-center justify-center rounded-xl text-xs font-semibold shadow-lg ring-1 transition",
            props.orbiting
              ? "bg-emerald-500/25 text-emerald-200 ring-emerald-400/45"
              : "text-white/85 ring-white/15 hover:bg-white/15",
          ].join(" ")}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a8 8 0 1 0-2.4 3.4" />
            <path d="M17 15h3v3" />
          </svg>
        </button>
        <button
          type="button"
          onClick={props.onResetHome}
          title="Reset north & global view"
          aria-label="Reset globe view"
          className="glass flex h-9 w-9 items-center justify-center rounded-xl text-white/85 shadow-lg ring-1 ring-white/15 transition hover:bg-white/15"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12 3 16 14 12 11 8 14 12 3" />
            <circle cx="12" cy="12" r="9" />
          </svg>
        </button>
      </div>
    </>
  );
}
