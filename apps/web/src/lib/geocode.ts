import type { SearchResponse } from "@terra/shared";

type SearchResult = SearchResponse["results"][number];

export const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
export const REVERSE_GEOCODE_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";

export interface OpenMeteoGeocodePlace {
  id?: number;
  name?: string;
  latitude?: number;
  longitude?: number;
  country_code?: string;
  admin1?: string;
  feature_code?: string;
}

/** Map an Open-Meteo geocoding JSON payload to the shared SearchResponse contract. */
export function mapGeocodingResponse(query: string, payload: unknown): SearchResponse {
  const results: SearchResult[] = [];
  const list = (payload as { results?: OpenMeteoGeocodePlace[] } | null)?.results;
  if (Array.isArray(list)) {
    for (const item of list) {
      if (!item || typeof item.name !== "string" || typeof item.latitude !== "number" || typeof item.longitude !== "number") continue;
      const result: SearchResult = {
        id: "geo:" + (item.id ?? item.name + ":" + item.latitude + ":" + item.longitude),
        name: item.name,
        kind: item.feature_code && /^PPL/.test(item.feature_code) ? "place" : "poi",
        lat: item.latitude,
        lon: item.longitude
      };
      if (item.country_code) result.country = item.country_code;
      if (item.admin1) result.admin = item.admin1;
      results.push(result);
    }
  }
  return { query, results };
}

/** Live place search using Open-Meteo's free geocoding API (no key, CORS enabled). */
export async function geocodePlaces(query: string): Promise<SearchResponse> {
  const url = GEOCODING_URL + "?name=" + encodeURIComponent(query) + "&count=6&language=en&format=json";
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error("geocoding HTTP " + res.status);
  const data = await res.json();
  return mapGeocodingResponse(query, data);
}

/** Turn a BigDataCloud reverse geocode payload into a readable place label. */
export function formatReverseGeocode(payload: unknown, lat: number, lon: number): string {
  const p = (payload ?? {}) as Record<string, unknown>;
  const parts: string[] = [];
  for (const key of ["locality", "city", "principalSubdivision", "countryName"]) {
    const value = p[key];
    if (typeof value === "string" && value.trim() && !parts.includes(value.trim())) parts.push(value.trim());
  }
  if (parts.length > 0) return parts.slice(0, 2).join(", ");
  return lat.toFixed(3) + ", " + lon.toFixed(3);
}

export async function reverseGeocodeName(lat: number, lon: number): Promise<string> {
  try {
    const url = REVERSE_GEOCODE_URL + "?latitude=" + lat + "&longitude=" + lon + "&localityLanguage=en";
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return lat.toFixed(3) + ", " + lon.toFixed(3);
    return formatReverseGeocode(await res.json(), lat, lon);
  } catch {
    return lat.toFixed(3) + ", " + lon.toFixed(3);
  }
}

/** Colour for an earthquake marker by magnitude. */
export function quakeColorClass(magnitude: number): "high" | "medium" | "low" {
  if (magnitude >= 5) return "high";
  if (magnitude >= 3.5) return "medium";
  return "low";
}
