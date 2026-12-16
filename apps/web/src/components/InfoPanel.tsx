"use client";
import type { SearchResponse, WeatherResponse } from "@terra/shared";
import type { LayerState } from "./Globe";

const SECTION_TITLES: Record<string, string> = {
  places: "Places",
  layers: "Layers",
  weather: "Weather",
  social: "Social",
  time: "Timeline"
};

const LAYER_ROWS: { key: keyof LayerState; label: string; hint: string }[] = [
  { key: "lighting", label: "Sun lighting (day / night)", hint: "Shows the day/night terminator on the globe." },
  { key: "atmosphere", label: "Atmosphere glow", hint: "Blue haze around the limb of the Earth." },
  { key: "fog", label: "Distance fog", hint: "Fades the horizon when you zoom out." },
  { key: "quakes", label: "USGS earthquakes (M2.5+, 24h)", hint: "Live earthquake markers from the USGS GeoJSON feed, sized by magnitude." }
];

export function InfoPanel(props: {
  open: boolean;
  onClose: () => void;
  active: string;
  search?: SearchResponse | null;
  weather?: WeatherResponse | null;
  searchError?: string | null;
  demoActive?: boolean;
  layers: LayerState;
  onLayerChange: (key: keyof LayerState) => void;
  year: number;
}) {
  if (!props.open) return null;
  const section = props.active || "places";
  const weatherLive = props.weather?.source === "open-meteo";

  return (
    <div className="glass fixed right-4 top-24 z-50 h-[72vh] w-[360px] overflow-y-auto rounded-2xl shadow-2xl ring-1 ring-white/10">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="font-semibold">
          Information <span className="ml-1 text-xs font-normal text-white/50">· {SECTION_TITLES[section] ?? section}</span>
        </div>
        <button onClick={props.onClose} aria-label="Close information panel" className="rounded-lg bg-white/5 px-2 py-1 ring-1 ring-white/10 hover:bg-white/10">✕</button>
      </div>

      <div className="space-y-4 p-4">
        {props.demoActive && (
          <div className="rounded-lg bg-sky-500/15 p-2 text-[11px] text-sky-100 ring-1 ring-sky-400/30">
            Static client demo - the Fastify API is not deployed here. Place search uses Open-Meteo geocoding, clicking the globe drops a pin with reverse geocoding, and weather and USGS earthquakes are fetched directly from your browser.
          </div>
        )}
        {section === "places" && (
          <>
            <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
              <div className="text-sm font-medium">Search Results</div>
              {props.searchError && (
                <div className="mt-2 rounded-lg bg-red-500/15 p-2 text-xs text-red-200 ring-1 ring-red-400/30">{props.searchError}</div>
              )}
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
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium">Weather</div>
                {props.weather && (
                  <span className={"rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide " + (weatherLive ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-200")}>
                    {weatherLive ? "live · Open-Meteo" : "fallback sample"}
                  </span>
                )}
              </div>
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
                <div className="mt-2 text-sm text-white/50">Search a place to load the weather for its first result.</div>
              )}
            </div>
          </>
        )}

        {section === "weather" && (
          <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium">Current weather</div>
              {props.weather && (
                <span className={"rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide " + (weatherLive ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-200")}>
                  {weatherLive ? "live · Open-Meteo" : "fallback sample"}
                </span>
              )}
            </div>
            {props.weather ? (
              <div className="mt-2 text-sm text-white/80">
                <div className="text-base text-white">{props.weather.summary}</div>
                <div className="text-xs text-white/50">{props.weather.lat.toFixed(2)}, {props.weather.lon.toFixed(2)} · {new Date(props.weather.timestamp).toLocaleString()}</div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-white/70">
                  <div>Temp: {props.weather.temperatureC}°C</div>
                  <div>Wind: {props.weather.windMps} m/s</div>
                  <div>Humidity: {props.weather.humidityPct}%</div>
                  <div>Pressure: {props.weather.pressureHpa} hPa</div>
                </div>
                <div className="mt-2 text-xs text-white/50">Weather comes from the Open-Meteo forecast API (no key needed). If Open-Meteo is unreachable the API returns a clearly labelled sample.</div>
              </div>
            ) : (
              <div className="mt-2 text-sm text-white/50">Search a place first - the weather for its first result is loaded automatically.</div>
            )}
          </div>
        )}

        {section === "layers" && (
          <div className="space-y-3 rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
            <div className="text-sm font-medium">Globe layers</div>
            {LAYER_ROWS.map((row) => (
              <label key={row.key} className="flex cursor-pointer items-start justify-between gap-3 text-sm text-white/85">
                <span>
                  <span className="block">{row.label}</span>
                  <span className="block text-xs text-white/50">{row.hint}</span>
                </span>
                <input
                  type="checkbox"
                  checked={props.layers[row.key]}
                  onChange={() => props.onLayerChange(row.key)}
                  aria-label={row.label}
                  className="mt-0.5 h-4 w-4 accent-terra-blue"
                />
              </label>
            ))}
            <p className="text-xs text-white/50">Toggles apply to the globe immediately. Base imagery is chosen with the layer picker inside the globe.</p>
          </div>
        )}

        {section === "social" && (
          <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
            <div className="text-sm font-medium">Social layer (MVP)</div>
            <p className="mt-2 text-sm text-white/70">Shared sessions are available through the API: POST /sessions with a title and a mode (public, private, classroom, webinar) and GET /sessions to list them. A map-based social feed is not implemented yet.</p>
          </div>
        )}

        {section === "time" && (
          <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
            <div className="text-sm font-medium">Timeline: {props.year}</div>
            <p className="mt-2 text-sm text-white/70">The globe clock is set to 21 June {props.year}, 12:00 UTC, so the sun position and day/night terminator follow the slider at the bottom of the screen.</p>
            <p className="mt-2 text-xs text-white/50">Historical imagery reconstruction and future projections are not implemented yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
