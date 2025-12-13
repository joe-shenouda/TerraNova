"use client";
import type { SearchResponse, WeatherResponse } from "@terra/shared";

export function InfoPanel(props: { open: boolean; onClose: () => void; search?: SearchResponse | null; weather?: WeatherResponse | null }) {
  if (!props.open) return null;
  return (
    <div className="glass fixed right-4 top-24 z-50 h-[72vh] w-[360px] overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="font-semibold">Information</div>
        <button onClick={props.onClose} className="rounded-lg bg-white/5 px-2 py-1 ring-1 ring-white/10 hover:bg-white/10">✕</button>
      </div>

      <div className="space-y-4 p-4">
        <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
          <div className="text-sm font-medium">Search Results</div>
          <div className="mt-2 space-y-2 text-sm text-white/80">
            {props.search?.results?.length ? (
              props.search.results.map((r) => (
                <div key={r.id} className="rounded-lg bg-white/5 p-2 ring-1 ring-white/10">
                  <div className="font-medium text-white">{r.name}</div>
                  <div className="text-xs text-white/60">{r.kind} • {r.lat.toFixed(4)}, {r.lon.toFixed(4)}</div>
                </div>
              ))
            ) : (
              <div className="text-white/50">No results yet. Use the search bar.</div>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
          <div className="text-sm font-medium">Weather (Mock)</div>
          {props.weather ? (
            <div className="mt-2 text-sm text-white/80">
              <div>{props.weather.summary}</div>
              <div className="mt-1 grid grid-cols-2 gap-2 text-xs text-white/70">
                <div>Temp: {props.weather.temperatureC}°C</div>
                <div>Wind: {props.weather.windMps} m/s</div>
                <div>Humidity: {props.weather.humidityPct}%</div>
                <div>Pressure: {props.weather.pressureHpa} hPa</div>
              </div>
            </div>
          ) : (
            <div className="mt-2 text-sm text-white/50">Search to load a sample weather call.</div>
          )}
        </div>
      </div>
    </div>
  );
}
