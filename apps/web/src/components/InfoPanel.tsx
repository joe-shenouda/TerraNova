"use client";
import type { SearchResponse, WeatherResponse } from "@terra/shared";
import {
  BASEMAPS,
  SHOWCASE_DESTINATIONS,
  formatCoordinates,
  formatUtcMinutes,
  type BasemapId,
  type CameraTarget,
  type ShowcaseDestination,
} from "../lib/imagery";
import type { LayerState, QuakeInfo } from "./Globe";

const SECTION_TITLES: Record<string, string> = {
  explore: "Explore 3D",
  places: "Places",
  layers: "Basemaps & Layers",
  weather: "Live Weather",
  time: "Solar & Day/Night",
};

const SEASONS = [
  { month: 3, label: "March Equinox" },
  { month: 6, label: "June Solstice" },
  { month: 9, label: "Sept Equinox" },
  { month: 12, label: "Dec Solstice" },
];

const LAYER_ROWS: { key: keyof LayerState; label: string; hint: string }[] = [
  { key: "terrain", label: "3D Global Elevation Terrain", hint: "Real mountains, canyons, and coastlines (1.25× relief)." },
  { key: "labels", label: "Boundaries & Place Labels", hint: "Crisp borders, cities, and landmarks over satellite imagery." },
  { key: "roads", label: "Roads & Transportation", hint: "Highways and transport networks overlaid on imagery." },
  { key: "nightLights", label: "NASA City Lights (Night Side)", hint: "VIIRS Black Marble golden glow across the night hemisphere." },
  { key: "lighting", label: "Solar Day / Night Lighting", hint: "Real-time sun illumination and day/night terminator." },
  { key: "atmosphere", label: "Atmospheric Scattering", hint: "Horizon glow and Rayleigh sky scattering." },
  { key: "fog", label: "Aerial Perspective Fog", hint: "Soft distance haze across far ridges and horizons." },
  { key: "quakes", label: "Live USGS Earthquakes (M2.5+)", hint: "Click any marker on the globe to inspect magnitude & depth." },
];

export function InfoPanel(props: {
  open: boolean;
  onClose: () => void;
  active: string;
  basemap: BasemapId;
  onBasemapChange: (id: BasemapId) => void;
  search?: SearchResponse | null;
  weather?: WeatherResponse | null;
  selectedQuake?: QuakeInfo | null;
  searchError?: string | null;
  layers: LayerState;
  onLayerChange: (key: keyof LayerState) => void;
  onFlyTo: (target: CameraTarget) => void;
  onSelectDestination: (dest: ShowcaseDestination) => void;
  utcMinutes: number;
  solarMonth: number;
  onSolarMonthChange: (month: number) => void;
}) {
  if (!props.open) return null;
  const section = props.active || "explore";
  const weatherLive = props.weather?.source === "open-meteo";

  return (
    <aside className="glass fixed right-4 top-20 z-50 max-h-[calc(100vh-11.5rem)] w-[356px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl shadow-2xl ring-1 ring-white/10">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0d1220]/90 px-4 py-3 backdrop-blur-md">
        <div className="text-sm font-semibold text-white">
          {SECTION_TITLES[section] ?? section}
        </div>
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Close panel"
          className="rounded-lg bg-white/5 px-2 py-1 text-xs text-white/75 ring-1 ring-white/10 transition hover:bg-white/15 hover:text-white"
        >
          ✕
        </button>
      </div>

      <div className="space-y-4 p-4">
        {section === "explore" && (
          <div className="space-y-2.5">
            <p className="text-xs leading-relaxed text-white/65">
              Jump directly to high-resolution satellite and 3D terrain vistas. Drag to tilt or enable{" "}
              <span className="text-sky-300">Orbit</span> on the right controls.
            </p>
            <div className="grid grid-cols-1 gap-2">
              {SHOWCASE_DESTINATIONS.map((dest) => (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => props.onSelectDestination(dest)}
                  className="group flex items-center justify-between rounded-xl bg-white/5 px-3 py-2.5 text-left ring-1 ring-white/10 transition hover:bg-sky-500/15 hover:ring-sky-400/40"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white group-hover:text-sky-200">
                      {dest.name}
                    </div>
                    <div className="text-[11px] text-white/55">{dest.region}</div>
                  </div>
                  <span className="ml-2 shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-sky-200">
                    {dest.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {section === "places" && (
          <>
            {props.selectedQuake && (
              <div className="rounded-xl bg-amber-500/10 p-3 ring-1 ring-amber-400/35">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">
                    USGS Seismic Event
                  </span>
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-200">
                    M {props.selectedQuake.magnitude.toFixed(1)}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-medium text-white">{props.selectedQuake.title}</div>
                <div className="mt-1 text-xs text-white/65">
                  Depth: {props.selectedQuake.depthKm.toFixed(1)} km ·{" "}
                  {formatCoordinates(props.selectedQuake.lat, props.selectedQuake.lon)}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      props.onFlyTo({
                        id: "quake:" + props.selectedQuake!.lat + "," + props.selectedQuake!.lon,
                        name: props.selectedQuake!.title,
                        lat: props.selectedQuake!.lat,
                        lon: props.selectedQuake!.lon,
                        altitudeM: 85_000,
                        pitchDeg: -45,
                      })
                    }
                    className="rounded-lg bg-amber-400/20 px-2.5 py-1 text-xs font-medium text-amber-100 ring-1 ring-amber-400/40 hover:bg-amber-400/30"
                  >
                    Zoom to Epicenter
                  </button>
                  {props.selectedQuake.url && (
                    <a
                      href={props.selectedQuake.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-sky-300 underline hover:text-sky-200"
                    >
                      USGS details ↗
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
              <div className="text-xs font-semibold uppercase tracking-wider text-white/60">
                Search Results
              </div>
              {props.searchError && (
                <div className="mt-2 rounded-lg bg-red-500/15 p-2 text-xs text-red-200 ring-1 ring-red-400/30">
                  {props.searchError}
                </div>
              )}
              <div className="mt-2 space-y-2 text-sm text-white/85">
                {props.search?.results?.length ? (
                  props.search.results.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() =>
                        props.onFlyTo({
                          id: r.id,
                          name: r.name,
                          lat: r.lat,
                          lon: r.lon,
                          altitudeM: r.kind === "poi" ? 4500 : 18_000,
                          pitchDeg: -40,
                        })
                      }
                      className="w-full rounded-lg bg-white/5 p-2.5 text-left ring-1 ring-white/10 transition hover:bg-sky-500/15 hover:ring-sky-400/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-white">{r.name}</span>
                        <span className="text-[10px] text-sky-300">Fly ↗</span>
                      </div>
                      <div className="mt-0.5 text-xs text-white/55">
                        {[r.admin, r.country].filter(Boolean).join(", ") || r.kind} ·{" "}
                        {formatCoordinates(r.lat, r.lon)}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="text-xs text-white/50">
                    Search any place above or click anywhere on the 3D globe to drop a pin and inspect live weather.
                  </div>
                )}
              </div>
            </div>

            {props.weather && (
              <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/60">
                    Local Weather
                  </div>
                  <span
                    className={
                      "rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide " +
                      (weatherLive
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-200")
                    }
                  >
                    {weatherLive ? "Live · Open-Meteo" : "Offline sample"}
                  </span>
                </div>
                <div className="mt-2 text-sm font-medium text-white">{props.weather.summary}</div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-white/75">
                  <div className="rounded-lg bg-black/25 px-2.5 py-1.5">
                    <span className="block text-[10px] text-white/45">Temp</span>
                    <span className="font-mono text-sm text-white">{props.weather.temperatureC}°C</span>
                  </div>
                  <div className="rounded-lg bg-black/25 px-2.5 py-1.5">
                    <span className="block text-[10px] text-white/45">Wind</span>
                    <span className="font-mono text-sm text-white">{props.weather.windMps} m/s</span>
                  </div>
                  <div className="rounded-lg bg-black/25 px-2.5 py-1.5">
                    <span className="block text-[10px] text-white/45">Humidity</span>
                    <span className="font-mono text-sm text-white">{props.weather.humidityPct}%</span>
                  </div>
                  <div className="rounded-lg bg-black/25 px-2.5 py-1.5">
                    <span className="block text-[10px] text-white/45">Pressure</span>
                    <span className="font-mono text-sm text-white">{props.weather.pressureHpa} hPa</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {section === "weather" && (
          <div className="rounded-xl bg-white/5 p-3.5 ring-1 ring-white/10">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-white">Atmospheric Conditions</div>
              {props.weather && (
                <span
                  className={
                    "rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide " +
                    (weatherLive
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-200")
                  }
                >
                  {weatherLive ? "Live · Open-Meteo" : "Offline sample"}
                </span>
              )}
            </div>
            {props.weather ? (
              <div className="mt-2.5 text-sm text-white/85">
                <div className="text-base font-semibold text-white">{props.weather.summary}</div>
                <div className="mt-0.5 font-mono text-[11px] text-white/50">
                  {formatCoordinates(props.weather.lat, props.weather.lon)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-black/25 p-2.5">
                    <div className="text-[10px] text-white/45">Temperature</div>
                    <div className="font-mono text-base font-semibold text-white">{props.weather.temperatureC}°C</div>
                  </div>
                  <div className="rounded-lg bg-black/25 p-2.5">
                    <div className="text-[10px] text-white/45">Wind Speed</div>
                    <div className="font-mono text-base font-semibold text-white">{props.weather.windMps} m/s</div>
                  </div>
                  <div className="rounded-lg bg-black/25 p-2.5">
                    <div className="text-[10px] text-white/45">Humidity</div>
                    <div className="font-mono text-base font-semibold text-white">{props.weather.humidityPct}%</div>
                  </div>
                  <div className="rounded-lg bg-black/25 p-2.5">
                    <div className="text-[10px] text-white/45">Pressure</div>
                    <div className="font-mono text-base font-semibold text-white">{props.weather.pressureHpa} hPa</div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-white/55">
                Search a city, pick an Explore 3D destination, or click anywhere on the globe to stream live Open-Meteo weather.
              </p>
            )}
          </div>
        )}

        {section === "layers" && (
          <>
            <div className="space-y-2 rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
              <div className="text-xs font-semibold uppercase tracking-wider text-white/60">
                High-Resolution Basemap
              </div>
              <div className="grid grid-cols-2 gap-2">
                {BASEMAPS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => props.onBasemapChange(b.id)}
                    aria-pressed={props.basemap === b.id}
                    className={[
                      "rounded-xl p-2.5 text-left ring-1 transition",
                      props.basemap === b.id
                        ? "bg-sky-500/20 text-white ring-sky-400/60"
                        : "bg-black/20 text-white/75 ring-white/10 hover:bg-white/10",
                    ].join(" ")}
                  >
                    <div className="text-xs font-semibold">{b.label}</div>
                    <div className="mt-0.5 text-[10px] leading-snug text-white/55">{b.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
              <div className="text-xs font-semibold uppercase tracking-wider text-white/60">
                3D &amp; Intelligence Overlays
              </div>
              {LAYER_ROWS.map((row) => (
                <label
                  key={row.key}
                  className="flex cursor-pointer items-start justify-between gap-3 text-sm text-white/90"
                >
                  <span>
                    <span className="block text-xs font-medium">{row.label}</span>
                    <span className="block text-[11px] text-white/50">{row.hint}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={props.layers[row.key]}
                    onChange={() => props.onLayerChange(row.key)}
                    aria-label={row.label}
                    className="mt-0.5 h-4 w-4 accent-sky-400"
                  />
                </label>
              ))}
            </div>
          </>
        )}

        {section === "time" && (
          <div className="space-y-3 rounded-xl bg-white/5 p-3.5 ring-1 ring-white/10">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-white/60">
                Live Solar Position
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-sky-300">
                {formatUtcMinutes(props.utcMinutes)}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-white/65">
                Use the bottom Solar Time bar or press Play to sweep sunrise and sunset across Earth while NASA VIIRS Black Marble city lights illuminate the night side.
              </p>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-medium text-white/75">Seasonal Sun Angle</div>
              <div className="grid grid-cols-2 gap-1.5">
                {SEASONS.map((s) => (
                  <button
                    key={s.month}
                    type="button"
                    onClick={() => props.onSolarMonthChange(s.month)}
                    aria-pressed={props.solarMonth === s.month}
                    className={[
                      "rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 transition",
                      props.solarMonth === s.month
                        ? "bg-sky-500/25 text-sky-200 ring-sky-400/50"
                        : "bg-black/20 text-white/70 ring-white/10 hover:bg-white/10",
                    ].join(" ")}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
