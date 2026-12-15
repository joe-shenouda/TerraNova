import { test } from "node:test";
import assert from "node:assert/strict";
import { CreateSessionRequestSchema, ListSessionsResponseSchema, WeatherResponseSchema, SearchResponseSchema } from "../src/contracts.ts";

test("CreateSessionRequestSchema defaults mode to private", () => {
  const parsed = CreateSessionRequestSchema.parse({ title: "Route planning" });
  assert.equal(parsed.mode, "private");
});

test("CreateSessionRequestSchema accepts known modes and rejects unknown ones", () => {
  for (const mode of ["public", "private", "classroom", "webinar"]) {
    assert.equal(CreateSessionRequestSchema.parse({ title: "x", mode }).mode, mode);
  }
  assert.equal(CreateSessionRequestSchema.safeParse({ title: "x", mode: "secret" }).success, false);
  assert.equal(CreateSessionRequestSchema.safeParse({ title: "", mode: "public" }).success, false);
});

test("WeatherResponseSchema accepts live payloads with and without source", () => {
  const base = { lat: 1, lon: 2, timestamp: "2026-01-01T00:00:00Z", summary: "Clear sky", temperatureC: 10, windMps: 1, humidityPct: 50, pressureHpa: 1013 };
  assert.equal(WeatherResponseSchema.safeParse(base).success, true);
  const withSource = WeatherResponseSchema.parse({ ...base, source: "open-meteo" });
  assert.equal(withSource.source, "open-meteo");
  assert.equal(WeatherResponseSchema.safeParse({ ...base, temperatureC: "warm" }).success, false);
});

test("SearchResponseSchema and ListSessionsResponseSchema parse nested objects", () => {
  const search = SearchResponseSchema.parse({ query: "ams", results: [{ id: "a", name: "Amsterdam", kind: "place", lat: 52, lon: 4 }] });
  assert.equal(search.results[0].name, "Amsterdam");
  assert.equal(SearchResponseSchema.safeParse({ query: "ams", results: [{ id: "a", name: "x", kind: "city", lat: 0, lon: 0 }] }).success, false);
  const list = ListSessionsResponseSchema.parse({ sessions: [{ id: "sess_1", title: "t", mode: "public", createdAt: "2026-01-01T00:00:00Z" }] });
  assert.equal(list.sessions.length, 1);
});
