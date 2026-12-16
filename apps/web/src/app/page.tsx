"use client";
import { useState } from "react";
import type { SearchResponse, WeatherResponse } from "@terra/shared";
import { TopBar } from "../components/TopBar";
import { LeftRail } from "../components/LeftRail";
import { TimeSlider } from "../components/TimeSlider";
import { InfoPanel } from "../components/InfoPanel";
import { Globe, type LayerState } from "../components/Globe";
import { searchDemoPlaces, fetchDemoWeather } from "../lib/localDemo";
import { geocodePlaces, reverseGeocodeName } from "../lib/geocode";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "1";

export default function Page() {
  const [active, setActive] = useState("places");
  const [year, setYear] = useState(2024);
  const [panelOpen, setPanelOpen] = useState(true);
  const [search, setSearch] = useState<SearchResponse | null>(null);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [demoActive, setDemoActive] = useState(DEMO_MODE);
  const [layers, setLayers] = useState<LayerState>({ lighting: true, atmosphere: true, fog: true, quakes: true });

  async function onSearch(q: string) {
    if (!q.trim()) return;
    setPanelOpen(true);
    setActive("places");
    setSearchError(null);
    if (DEMO_MODE) {
      setDemoActive(true);
      let data
      try {
        data = await geocodePlaces(q);
        if (data.results.length === 0) data = searchDemoPlaces(q);
      } catch {
        data = searchDemoPlaces(q);
      }
      setSearch(data);
      const first = data.results[0];
      if (first) setWeather(await fetchDemoWeather(first.lat, first.lon));
      return;
    }
    try {
      const res = await fetch(API_BASE + "/search?q=" + encodeURIComponent(q));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = (await res.json()) as SearchResponse;
      setSearch(data);

      const first = data.results?.[0];
      if (first) {
        const w = await fetch(API_BASE + "/weather?lat=" + first.lat + "&lon=" + first.lon);
        if (w.ok) setWeather((await w.json()) as WeatherResponse);
      }
    } catch {
      setSearchError("Could not reach the Terra Nova API (" + API_BASE + "). Is the API running?");
    }
  }

  function onLayerChange(key: keyof LayerState) {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function onGlobePick(lat: number, lon: number) {
    setPanelOpen(true);
    setActive("places");
    setDemoActive(DEMO_MODE);
    const name = DEMO_MODE ? await reverseGeocodeName(lat, lon) : lat.toFixed(3) + ", " + lon.toFixed(3);
    setSearch({ query: "map pick", results: [{ id: "pick:" + lat + "," + lon, name, kind: "coordinate", lat, lon }] });
    if (DEMO_MODE) {
      setWeather(await fetchDemoWeather(lat, lon));
    }
  }

  return (
    <div className="relative h-screen w-screen">
      <Globe year={year} layers={layers} onPick={(lat, lon) => { void onGlobePick(lat, lon); }} />
      <TopBar onSearch={onSearch} />
      <LeftRail active={active} onSelect={(k) => { setActive(k); setPanelOpen(true); }} />
      <TimeSlider value={year} onChange={setYear} />
      <InfoPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        active={active}
        search={search}
        weather={weather}
        searchError={searchError}
        demoActive={demoActive}
        layers={layers}
        onLayerChange={onLayerChange}
        year={year}
      />
    </div>
  );
}
