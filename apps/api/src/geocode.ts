import type { SearchResponse } from "@terra/shared";

export const DEFAULT_GEOCODE_BASE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;

export interface SearchResultItem {
  id: string;
  name: string;
  kind: "place" | "poi" | "coordinate";
  lat: number;
  lon: number;
  country?: string;
  admin?: string;
}

const FALLBACK_PLACES: readonly SearchResultItem[] = [
  { id: "place:ams", name: "Amsterdam", kind: "place", lat: 52.3676, lon: 4.9041, country: "NL", admin: "North Holland" },
  { id: "place:ber", name: "Berlin", kind: "place", lat: 52.52, lon: 13.405, country: "DE", admin: "Berlin" },
  { id: "poi:eiffel", name: "Eiffel Tower", kind: "poi", lat: 48.8584, lon: 2.2945, country: "FR", admin: "Paris" },
  { id: "place:lon", name: "London", kind: "place", lat: 51.5072, lon: -0.1276, country: "GB", admin: "England" },
  { id: "place:nyc", name: "New York", kind: "place", lat: 40.7128, lon: -74.006, country: "US", admin: "New York" },
  { id: "place:tyo", name: "Tokyo", kind: "place", lat: 35.6762, lon: 139.6503, country: "JP", admin: "Tokyo" },
  { id: "place:rtm", name: "Rotterdam", kind: "place", lat: 51.9244, lon: 4.4777, country: "NL", admin: "South Holland" },
  { id: "place:syd", name: "Sydney", kind: "place", lat: -33.8688, lon: 151.2093, country: "AU", admin: "New South Wales" }
];

const COORD_RE = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;

type FetchLike = typeof fetch;

export function buildGeocodeUrl(
  query: string,
  baseUrl: string = DEFAULT_GEOCODE_BASE_URL,
  count: number = 8
): string {
  const params = new URLSearchParams({
    name: query.trim(),
    count: String(Math.max(1, Math.min(20, count))),
    language: "en",
    format: "json"
  });
  return baseUrl + "?" + params.toString();
}

export function fallbackSearch(query: string): SearchResponse {
  const q = query.trim().toLowerCase();
  const matched = FALLBACK_PLACES.filter((p) => {
    const hay = [p.name, p.country ?? "", p.admin ?? ""].join(" ").toLowerCase();
    return hay.includes(q);
  });
  return {
    query,
    results: matched.length > 0 ? matched.map((item) => ({ ...item })) : []
  };
}

export interface GeocodeCache {
  get(key: string): SearchResponse | undefined;
  set(key: string, value: SearchResponse): void;
  clear(): void;
}

export function createGeocodeCache(ttlMs: number = DEFAULT_CACHE_TTL_MS): GeocodeCache {
  const store = new Map<string, { expiresAt: number; value: SearchResponse }>();
  return {
    get(key: string) {
      const entry = store.get(key);
      if (!entry) return undefined;
      if (Date.now() > entry.expiresAt) {
        store.delete(key);
        return undefined;
      }
      return entry.value;
    },
    set(key: string, value: SearchResponse) {
      if (store.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = store.keys().next().value;
        if (oldestKey !== undefined) store.delete(oldestKey);
      }
      store.set(key, { expiresAt: Date.now() + ttlMs, value });
    },
    clear() {
      store.clear();
    }
  };
}

const defaultCache = createGeocodeCache();

export async function searchPlaces(
  query: string,
  options: {
    baseUrl?: string;
    timeoutMs?: number;
    fetchImpl?: FetchLike;
    cache?: GeocodeCache;
  } = {}
): Promise<SearchResponse> {
  const trimmed = query.trim();
  const coordMatch = COORD_RE.exec(trimmed);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lon = Number(coordMatch[2]);
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return {
        query,
        results: [{ id: `coord:${lat},${lon}`, name: `${lat}, ${lon}`, kind: "coordinate", lat, lon }]
      };
    }
  }

  const baseUrl = options.baseUrl ?? process.env.GEOCODE_API_URL ?? DEFAULT_GEOCODE_BASE_URL;
  const cache = options.cache ?? defaultCache;
  const cacheKey = `${baseUrl}::${trimmed.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return { query, results: cached.results };
  }

  const timeoutMs = options.timeoutMs ?? 5000;
  const doFetch = options.fetchImpl ?? fetch;
  try {
    const res = await doFetch(buildGeocodeUrl(trimmed, baseUrl), {
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!res.ok) {
      return fallbackSearch(query);
    }
    const data: any = await res.json();
    const rawResults = Array.isArray(data?.results) ? data.results : [];
    const mapped: SearchResultItem[] = rawResults
      .filter((r: any) => typeof r?.name === "string" && typeof r?.latitude === "number" && typeof r?.longitude === "number")
      .map((r: any, idx: number) => ({
        id: `place:${r.id ?? idx}`,
        name: String(r.name),
        kind: "place" as const,
        lat: Number(r.latitude),
        lon: Number(r.longitude),
        ...(typeof r.country_code === "string" ? { country: r.country_code } : {}),
        ...(typeof r.admin1 === "string" ? { admin: r.admin1 } : {})
      }));
    const payload: SearchResponse = { query, results: mapped };
    cache.set(cacheKey, payload);
    return payload;
  } catch {
    return fallbackSearch(query);
  }
}
