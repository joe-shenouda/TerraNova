import { WeatherResponseSchema, type WeatherResponse } from "@terra/shared";

export const DEFAULT_WEATHER_BASE_URL = "https://api.open-meteo.com/v1/forecast";

// WMO weather interpretation codes used by Open-Meteo's "current.weather_code".
const WMO_SUMMARIES: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow fall",
  73: "Moderate snow fall",
  75: "Heavy snow fall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail"
};

export function weatherCodeToSummary(code: number | null | undefined): string {
  if (typeof code !== "number" || !Number.isFinite(code)) return "Unknown conditions";
  return WMO_SUMMARIES[code] ?? ("Weather code " + code);
}

export function buildWeatherUrl(lat: number, lon: number, baseUrl: string = DEFAULT_WEATHER_BASE_URL): string {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m,pressure_msl,weather_code",
    wind_speed_unit: "ms",
    timezone: "auto"
  });
  return baseUrl + "?" + params.toString();
}

export function fallbackWeather(lat: number, lon: number): WeatherResponse {
  return WeatherResponseSchema.parse({
    lat,
    lon,
    timestamp: new Date().toISOString(),
    summary: "Partly cloudy (offline sample)",
    temperatureC: 12.3,
    windMps: 5.4,
    humidityPct: 76,
    pressureHpa: 1012,
    source: "fallback"
  });
}

type FetchLike = typeof fetch;

/**
 * Fetch current weather from Open-Meteo (no API key needed). Falls back to a
 * deterministic sample when the upstream service is unreachable or returns an
 * unexpected payload, so the /weather endpoint always answers.
 */
export async function fetchWeather(
  lat: number,
  lon: number,
  options: { baseUrl?: string; timeoutMs?: number; fetchImpl?: FetchLike } = {}
): Promise<WeatherResponse> {
  const baseUrl = options.baseUrl ?? process.env.WEATHER_API_URL ?? DEFAULT_WEATHER_BASE_URL;
  const timeoutMs = options.timeoutMs ?? 6000;
  const doFetch = options.fetchImpl ?? fetch;
  try {
    const res = await doFetch(buildWeatherUrl(lat, lon, baseUrl), { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return fallbackWeather(lat, lon);
    const data: any = await res.json();
    const cur = data?.current;
    if (!cur || typeof cur.temperature_2m !== "number") return fallbackWeather(lat, lon);
    return WeatherResponseSchema.parse({
      lat,
      lon,
      timestamp: typeof cur.time === "string" ? cur.time : new Date().toISOString(),
      summary: weatherCodeToSummary(cur.weather_code),
      temperatureC: cur.temperature_2m,
      windMps: typeof cur.wind_speed_10m === "number" ? cur.wind_speed_10m : 0,
      humidityPct: typeof cur.relative_humidity_2m === "number" ? cur.relative_humidity_2m : 0,
      pressureHpa: typeof cur.pressure_msl === "number" ? cur.pressure_msl : 0,
      source: "open-meteo"
    });
  } catch {
    return fallbackWeather(lat, lon);
  }
}
