import test from "node:test";
import assert from "node:assert/strict";
import { mapGeocodingResponse, formatReverseGeocode, quakeColorClass } from "../src/lib/geocode.ts";

test("mapGeocodingResponse maps Open-Meteo results to SearchResponse", () => {
  const out = mapGeocodingResponse("amst", {
    results: [
      { id: 1, name: "Amsterdam", latitude: 52.374, longitude: 4.8897, country_code: "NL", admin1: "North Holland", feature_code: "PPLC" },
      { id: 2, name: "Amsterdam", latitude: 42.94, longitude: -74.19, country_code: "US", admin1: "New York", feature_code: "MT" },
      { name: "Broken" }
    ]
  });
  assert.equal(out.query, "amst");
  assert.equal(out.results.length, 2);
  assert.equal(out.results[0].id, "geo:1");
  assert.equal(out.results[0].kind, "place");
  assert.equal(out.results[0].country, "NL");
  assert.equal(out.results[0].admin, "North Holland");
  assert.equal(out.results[1].kind, "poi");
});

test("mapGeocodingResponse tolerates empty or malformed payloads", () => {
  assert.deepEqual(mapGeocodingResponse("x", null).results, []);
  assert.deepEqual(mapGeocodingResponse("x", { results: "nope" }).results, []);
});

test("formatReverseGeocode builds labels and falls back to coordinates", () => {
  assert.equal(formatReverseGeocode({ locality: "Amsterdam", principalSubdivision: "North Holland", countryName: "Netherlands" }, 52.37, 4.9), "Amsterdam, North Holland");
  assert.equal(formatReverseGeocode(null, 12.3456, 78.9), "12.346, 78.900");
  assert.equal(formatReverseGeocode({}, -33.8568, 151.2153), "-33.857, 151.215");
});

test("quakeColorClass buckets magnitudes", () => {
  assert.equal(quakeColorClass(6.1), "high");
  assert.equal(quakeColorClass(4.2), "medium");
  assert.equal(quakeColorClass(2.7), "low");
});
