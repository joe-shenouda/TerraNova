import type { SearchResponse, WeatherResponse } from "@terra/shared";

type SearchResult = SearchResponse["results"][number];

const DEMO_PLACES: SearchResult[] = [
  { id: "place:ams", name: "Amsterdam", kind: "place", lat: 52.3676, lon: 4.9041, country: "NL" },
  { id: "poi:eiffel", name: "Eiffel Tower", kind: "poi", lat: 48.8584, lon: 2.2945, country: "FR", admin: "Paris" },
  { id: "place:london", name: "London", kind: "place", lat: 51.5074, lon: -0.1278, country: "GB" },
  { id: "poi:liberty", name: "Statue of Liberty", kind: "poi", lat: 40.6892, lon: -74.0445, country: "US", admin: "New York" },
  { id: "poi:tokyo-tower", name: "Tokyo Tower", kind: "poi", lat: 35.6586, lon: 139.7454, country: "JP", admin: "Tokyo" },
  { id: "poi:opera-house", name: "Sydney Opera House", kind: "poi", lat: -33.8568, lon: 151.2153, country: "AU", admin: "Sydney" },
  { id: "poi:giza", name: "Great Pyramid of Giza", kind: "poi", lat: 29.9792, lon: 31.1342, country: "EG", admin: "Giza" },
  { id: "poi:christ-redeemer", name: "Christ the Redeemer", kind: "poi", lat: -22.9519, lon: -43.2105, country: "BR", admin: "Rio de Janeiro" },
  { id: "place:capetown", name: "Cape Town", kind: "place", lat: -33.9249, lon: 18.4241, country: "ZA" },
  { id: "place:grand-canyon", name: "Grand Canyon", kind: "place", lat: 36.0544, lon: -112.1401, country: "US", admin: "Arizona" },
  { id: "poi:colosseum", name: "Colosseum", kind: "poi", lat: 41.8902, lon: 12.4922, country: "IT", admin: "Rome" },
  { id: "poi:brandenburg", name: "Brandenburg Gate", kind: "poi", lat: 52.5163, lon: 13.3777, country: "DE", admin: "Berlin" }
];

const WMO_SUMMARIES: Record<number, string> = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Depositing rime fog",
  51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle", 61: "Slight rain", 63: "Moderate rain",
  65: "Heavy rain", 71: "Slight snow fall", 73: "Moderate snow fall", 75: "Heavy snow fall",
  80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers", 95: "Thunderstorm"
};

export function searchDemoPlaces(query: string): SearchResponse {
  const q = query.trim().toLowerCase();
  const matches = DEMO_PLACES.filter((p) =>
    !q || p.name.toLowerCase().includes(q) || (p.admin || "").toLowerCase().includes(q) || (p.country || "").toLowerCase().includes(q)
  );
  return { query, results: matches.length > 0 ? matches : DEMO_PLACES.slice(0, 2) };
}

export function fallbackDemoWeather(lat: number, lon: number): WeatherResponse {
  return {
    lat, lon, timestamp: new Date().toISOString(), summary: "Partly cloudy (offline sample)",
    temperatureC: 12.3, windMps: 5.4, humidityPct: 76, pressureHpa: 1012, source: "fallback"
  };
}

export async function fetchDemoWeather(lat: number, lon: number): Promise<WeatherResponse> {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
    "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,pressure_msl,weather_code&wind_speed_unit=ms&timezone=auto";
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return fallbackDemoWeather(lat, lon);
    const data = await res.json() as { current?: Record<string, unknown> };
    const cur = data.current;
    if (!cur || typeof cur.temperature_2m !== "number") return fallbackDemoWeather(lat, lon);
    const code = typeof cur.weather_code === "number" ? cur.weather_code : -1;
    return {
      lat, lon,
      timestamp: typeof cur.time === "string" ? cur.time : new Date().toISOString(),
      summary: WMO_SUMMARIES[code] ?? "Unknown conditions",
      temperatureC: cur.temperature_2m,
      windMps: typeof cur.wind_speed_10m === "number" ? cur.wind_speed_10m : 0,
      humidityPct: typeof cur.relative_humidity_2m === "number" ? cur.relative_humidity_2m : 0,
      pressureHpa: typeof cur.pressure_msl === "number" ? cur.pressure_msl : 0,
      source: "open-meteo"
    };
  } catch {
    return fallbackDemoWeather(lat, lon);
  }
}
