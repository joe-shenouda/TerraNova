"use client";
import { useEffect, useRef, useState } from "react";
import type { SearchResponse, WeatherResponse } from "@terra/shared";
import { TopBar } from "../components/TopBar";
import { LeftRail } from "../components/LeftRail";
import { TimeSlider } from "../components/TimeSlider";
import { InfoPanel } from "../components/InfoPanel";
import { CameraControls, type TelemetryState } from "../components/CameraControls";
import { Globe, type GlobeHandle, type LayerState, type QuakeInfo } from "../components/Globe";
import { searchDemoPlaces, fetchDemoWeather } from "../lib/localDemo";
import { geocodePlaces, reverseGeocodeName } from "../lib/geocode";
import {
  INITIAL_VIEW,
  type BasemapId,
  type CameraTarget,
  type ShowcaseDestination,
} from "../lib/imagery";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "1";

function currentUtcMinutes(): number {
  const now = new Date();
  return now.getUTCHours() * 60 + now.getUTCMinutes();
}

function parseCoordinateQuery(raw: string): { lat: number; lon: number } | null {
  const m = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return null;
  }
  return { lat, lon };
}

export default function Page() {
  const globeRef = useRef<GlobeHandle | null>(null);
  const [active, setActive] = useState("explore");
  const [panelOpen, setPanelOpen] = useState(true);
  const [basemap, setBasemap] = useState<BasemapId>("satellite");
  const [utcMinutes, setUtcMinutes] = useState<number>(1020);
  const [solarMonth, setSolarMonth] = useState<number>(6);
  const [solarPlaying, setSolarPlaying] = useState<boolean>(false);
  const [orbiting, setOrbiting] = useState<boolean>(false);
  const [search, setSearch] = useState<SearchResponse | null>(null);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [selectedQuake, setSelectedQuake] = useState<QuakeInfo | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryState>({
    cursorLat: null,
    cursorLon: null,
    altitudeM: INITIAL_VIEW.altitudeM,
    is3D: false,
  });
  const [layers, setLayers] = useState<LayerState>({
    terrain: true,
    labels: true,
    roads: false,
    nightLights: true,
    lighting: true,
    atmosphere: true,
    fog: true,
    quakes: true,
  });

  // Smoothly sweep solar time across 24 hours when Play is active.
  useEffect(() => {
    if (!solarPlaying) return;
    const id = window.setInterval(() => {
      setUtcMinutes((prev) => (prev + 8) % 1440);
    }, 60);
    return () => window.clearInterval(id);
  }, [solarPlaying]);

  function flyTo(target: CameraTarget, dropPin = true) {
    globeRef.current?.flyTo(target, dropPin);
  }

  async function loadWeatherFor(lat: number, lon: number) {
    if (DEMO_MODE) {
      setWeather(await fetchDemoWeather(lat, lon));
      return;
    }
    try {
      const w = await fetch(API_BASE + "/weather?lat=" + lat + "&lon=" + lon);
      if (w.ok) {
        setWeather((await w.json()) as WeatherResponse);
        return;
      }
    } catch {
      /* fallback to direct Open-Meteo */
    }
    setWeather(await fetchDemoWeather(lat, lon));
  }

  async function onSearch(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setPanelOpen(true);
    setActive("places");
    setSelectedQuake(null);
    setSearchError(null);

    const coords = parseCoordinateQuery(trimmed);
    if (coords) {
      const name = await reverseGeocodeName(coords.lat, coords.lon);
      setSearch({
        query: trimmed,
        results: [{ id: `coord:${coords.lat},${coords.lon}`, name, kind: "coordinate", lat: coords.lat, lon: coords.lon }],
      });
      flyTo({ id: `coord:${coords.lat},${coords.lon}`, name, lat: coords.lat, lon: coords.lon, altitudeM: 8000, pitchDeg: -38 });
      void loadWeatherFor(coords.lat, coords.lon);
      return;
    }

    let data: SearchResponse | null = null;
    if (!DEMO_MODE) {
      try {
        const res = await fetch(API_BASE + "/search?q=" + encodeURIComponent(trimmed));
        if (res.ok) data = (await res.json()) as SearchResponse;
      } catch {
        /* fall through to browser geocoding */
      }
    }

    if (!data) {
      try {
        data = await geocodePlaces(trimmed);
        if (data.results.length === 0) data = searchDemoPlaces(trimmed);
      } catch {
        data = searchDemoPlaces(trimmed);
      }
    }

    setSearch(data);
    const first = data.results[0];
    if (first) {
      flyTo({
        id: first.id,
        name: first.name,
        lat: first.lat,
        lon: first.lon,
        altitudeM: first.kind === "poi" ? 4500 : 18_000,
        pitchDeg: -40,
      });
      void loadWeatherFor(first.lat, first.lon);
    }
  }

  function onLayerChange(key: keyof LayerState) {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function onGlobePick(lat: number, lon: number) {
    setPanelOpen(true);
    setActive("places");
    setSelectedQuake(null);
    const name = await reverseGeocodeName(lat, lon);
    setSearch({
      query: "map pick",
      results: [{ id: "pick:" + lat + "," + lon, name, kind: "coordinate", lat, lon }],
    });
    void loadWeatherFor(lat, lon);
  }

  function onPickQuake(quake: QuakeInfo) {
    setPanelOpen(true);
    setActive("places");
    setSelectedQuake(quake);
    void loadWeatherFor(quake.lat, quake.lon);
  }

  function onSelectDestination(dest: ShowcaseDestination) {
    setSelectedQuake(null);
    flyTo(dest, true);
    void loadWeatherFor(dest.lat, dest.lon);
  }

  function onRailSelect(key: string) {
    if (panelOpen && active === key) {
      setPanelOpen(false);
    } else {
      setActive(key);
      setPanelOpen(true);
    }
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#050811]">
      <Globe
        ref={globeRef}
        basemap={basemap}
        utcMinutes={utcMinutes}
        solarMonth={solarMonth}
        layers={layers}
        orbiting={orbiting}
        onStopOrbit={() => setOrbiting(false)}
        onPick={(lat, lon) => { void onGlobePick(lat, lon); }}
        onPickQuake={onPickQuake}
        onTelemetry={setTelemetry}
      />

      <TopBar
        basemap={basemap}
        onBasemapChange={setBasemap}
        onSearch={(q) => { void onSearch(q); }}
        onOpenExplore={() => {
          setActive("explore");
          setPanelOpen(true);
        }}
      />

      <LeftRail active={active} panelOpen={panelOpen} onSelect={onRailSelect} />

      <CameraControls
        telemetry={telemetry}
        orbiting={orbiting}
        onZoomIn={() => globeRef.current?.zoomIn()}
        onZoomOut={() => globeRef.current?.zoomOut()}
        onToggleTilt={() => globeRef.current?.toggleTilt()}
        onToggleOrbit={() => setOrbiting((prev) => !prev)}
        onResetHome={() => {
          setOrbiting(false);
          globeRef.current?.resetHome();
        }}
      />

      <TimeSlider
        utcMinutes={utcMinutes}
        playing={solarPlaying}
        onChange={(m) => {
          setSolarPlaying(false);
          setUtcMinutes(m);
        }}
        onTogglePlay={() => setSolarPlaying((prev) => !prev)}
        onSetNow={() => {
          setSolarPlaying(false);
          setUtcMinutes(currentUtcMinutes());
          setSolarMonth(new Date().getUTCMonth() + 1);
        }}
      />

      <InfoPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        active={active}
        basemap={basemap}
        onBasemapChange={setBasemap}
        search={search}
        weather={weather}
        selectedQuake={selectedQuake}
        searchError={searchError}
        layers={layers}
        onLayerChange={onLayerChange}
        onFlyTo={(t) => {
          flyTo(t, true);
          void loadWeatherFor(t.lat, t.lon);
        }}
        onSelectDestination={onSelectDestination}
        utcMinutes={utcMinutes}
        solarMonth={solarMonth}
        onSolarMonthChange={setSolarMonth}
      />
    </div>
  );
}
