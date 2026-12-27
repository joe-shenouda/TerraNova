import { test } from "node:test";
import assert from "node:assert/strict";
import { isOriginAllowed, parseAllowedOrigins, DEFAULT_ALLOWED_ORIGINS } from "../src/cors.ts";
import { buildGeocodeUrl, createGeocodeCache, fallbackSearch, searchPlaces } from "../src/geocode.ts";

test("parseAllowedOrigins rejects wildcard and normalizes origins", () => {
  assert.deepEqual(parseAllowedOrigins(undefined), [...DEFAULT_ALLOWED_ORIGINS]);
  assert.deepEqual(parseAllowedOrigins("*, https://app.example.com/ , http://localhost:3000"), [
    "https://app.example.com",
    "http://localhost:3000"
  ]);
  assert.equal(isOriginAllowed("https://app.example.com", ["https://app.example.com"]), true);
  assert.equal(isOriginAllowed("https://evil.example.com", ["https://app.example.com"]), false);
  assert.equal(isOriginAllowed(undefined, ["https://app.example.com"]), true);
});

test("searchPlaces maps Open-Meteo results, caches hits, parses coordinates, and falls back on errors", async () => {
  assert.match(buildGeocodeUrl("Berlin"), /name=Berlin/);
  const coord = await searchPlaces("52.3676, 4.9041");
  assert.equal(coord.results[0].kind, "coordinate");

  let calls = 0;
  const cache = createGeocodeCache(60_000);
  const mockFetch = (async () => {
    calls += 1;
    return {
      ok: true,
      async json() {
        return {
          results: [{ id: 1, name: "Utrecht", latitude: 52.0907, longitude: 5.1214, country_code: "NL", admin1: "Utrecht" }]
        };
      }
    } as any;
  }) as typeof fetch;

  const first = await searchPlaces("Utrecht", { baseUrl: "http://mock/search", fetchImpl: mockFetch, cache });
  const second = await searchPlaces("utrecht", { baseUrl: "http://mock/search", fetchImpl: mockFetch, cache });
  assert.equal(calls, 1);
  assert.equal(first.results[0].name, "Utrecht");
  assert.equal(second.results[0].country, "NL");

  const failingFetch = (async () => ({ ok: false, status: 503 } as any)) as typeof fetch;
  const fb = await searchPlaces("Amsterdam", { baseUrl: "http://mock/fail", fetchImpl: failingFetch, cache: createGeocodeCache() });
  assert.equal(fb.results[0].name, "Amsterdam");
  assert.equal(fallbackSearch("tokyo").results[0].country, "JP");
});
