"use client";
import { useState } from "react";
import type { SearchResponse, WeatherResponse } from "@terra/shared";
import { TopBar } from "../components/TopBar";
import { LeftRail } from "../components/LeftRail";
import { TimeSlider } from "../components/TimeSlider";
import { InfoPanel } from "../components/InfoPanel";
import { Globe } from "../components/Globe";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";

export default function Page() {
  const [active, setActive] = useState("places");
  const [year, setYear] = useState(2024);
  const [panelOpen, setPanelOpen] = useState(true);
  const [search, setSearch] = useState<SearchResponse | null>(null);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);

  async function onSearch(q: string) {
    if (!q.trim()) return;
    setPanelOpen(true);
    const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(q)}`);
    const data = (await res.json()) as SearchResponse;
    setSearch(data);

    const first = data.results?.[0];
    if (first) {
      const w = await fetch(`${API_BASE}/weather?lat=${first.lat}&lon=${first.lon}`);
      setWeather((await w.json()) as WeatherResponse);
    }
  }

  return (
    <div className="relative h-screen w-screen">
      <Globe year={year} />
      <TopBar onSearch={onSearch} />
      <LeftRail active={active} onSelect={(k) => { setActive(k); setPanelOpen(true); }} />
      <TimeSlider value={year} onChange={setYear} />
      <InfoPanel open={panelOpen} onClose={() => setPanelOpen(false)} search={search} weather={weather} />
    </div>
  );
}
