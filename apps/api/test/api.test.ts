import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { buildApp } from "../src/app.ts";
import { weatherCodeToSummary, buildWeatherUrl, DEFAULT_WEATHER_BASE_URL } from "../src/weather.ts";

let mockServer: http.Server;
let app: Awaited<ReturnType<typeof buildApp>>;

before(async () => {
  mockServer = http.createServer((req, res) => {
    if (req.url && req.url.startsWith("/error")) {
      res.writeHead(503, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "down" }));
      return;
    }
    if (req.url && req.url.startsWith("/v1/search")) {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({
        results: [
          { id: 2950159, name: "Berlin", latitude: 52.52437, longitude: 13.41053, country_code: "DE", admin1: "State of Berlin" }
        ]
      }));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      current: { time: "2026-12-15T12:00", temperature_2m: 7.5, relative_humidity_2m: 81, wind_speed_10m: 4.2, pressure_msl: 1009.5, weather_code: 61 }
    }));
  });
  await new Promise<void>((resolve) => mockServer.listen(0, "127.0.0.1", () => resolve()));
  const address = mockServer.address();
  const port = typeof address === "object" && address ? address.port : 0;
  app = await buildApp({
    weatherBaseUrl: "http://127.0.0.1:" + port + "/v1/forecast",
    geocodeBaseUrl: "http://127.0.0.1:" + port + "/v1/search",
    allowedOrigins: ["https://joe-shenouda.github.io", "http://localhost:5173"],
    logger: false
  });
  await app.ready();
});

after(async () => {
  await app.close();
  await new Promise<void>((resolve) => mockServer.close(() => resolve()));
});

test("GET /health reports service, sessions store and weather mode", async () => {
  const res = await app.inject({ method: "GET", url: "/health" });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.ok, true);
  assert.equal(body.service, "terra-api");
  assert.equal(body.sessions, "memory");
  assert.match(body.weather, /open-meteo/);
  assert.match(body.geocoding, /open-meteo/);
});

test("CORS permits allowlisted origins and omits ACAO header for disallowed origins", async () => {
  const okRes = await app.inject({
    method: "GET",
    url: "/health",
    headers: { origin: "https://joe-shenouda.github.io" }
  });
  assert.equal(okRes.headers["access-control-allow-origin"], "https://joe-shenouda.github.io");

  const deniedRes = await app.inject({
    method: "GET",
    url: "/health",
    headers: { origin: "https://evil.example.com" }
  });
  assert.equal(deniedRes.headers["access-control-allow-origin"], undefined);
});

test("GET /search queries Open-Meteo geocoding and returns typed results", async () => {
  const res = await app.inject({ method: "GET", url: "/search?q=berlin" });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.query, "berlin");
  assert.equal(body.results.length, 1);
  assert.equal(body.results[0].name, "Berlin");
  assert.equal(body.results[0].country, "DE");
});

test("GET /search falls back to offline places when geocoding upstream fails", async () => {
  const address = mockServer.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const fallbackApp = await buildApp({
    geocodeBaseUrl: "http://127.0.0.1:" + port + "/error",
    logger: false
  });
  await fallbackApp.ready();
  const res = await fallbackApp.inject({ method: "GET", url: "/search?q=amsterdam" });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.results[0].name, "Amsterdam");
  await fallbackApp.close();
});

test("GET /search rejects an empty query with 400", async () => {
  const res = await app.inject({ method: "GET", url: "/search?q=" });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json().error, "validation_error");
});

test("GET /weather maps Open-Meteo current data", async () => {
  const res = await app.inject({ method: "GET", url: "/weather?lat=52.37&lon=4.9" });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.summary, "Slight rain");
  assert.equal(body.temperatureC, 7.5);
  assert.equal(body.windMps, 4.2);
  assert.equal(body.humidityPct, 81);
  assert.equal(body.pressureHpa, 1009.5);
  assert.equal(body.source, "open-meteo");
});

test("GET /weather falls back to sample data when upstream is unreachable", async () => {
  const fallbackApp = await buildApp({ weatherBaseUrl: "http://127.0.0.1:9/unreachable", logger: false });
  await fallbackApp.ready();
  const res = await fallbackApp.inject({ method: "GET", url: "/weather?lat=1&lon=2" });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.source, "fallback");
  assert.equal(body.lat, 1);
  assert.equal(body.lon, 2);
  await fallbackApp.close();
});

test("GET /weather falls back when upstream returns an error status", async () => {
  const address = mockServer.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const downApp = await buildApp({ weatherBaseUrl: "http://127.0.0.1:" + port + "/error", logger: false });
  await downApp.ready();
  const res = await downApp.inject({ method: "GET", url: "/weather?lat=10&lon=20" });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().source, "fallback");
  await downApp.close();
});

test("GET /weather rejects out-of-range coordinates", async () => {
  const res = await app.inject({ method: "GET", url: "/weather?lat=200&lon=0" });
  assert.equal(res.statusCode, 400);
});

test("POST /sessions creates a session and GET /sessions lists it", async () => {
  const created = await app.inject({ method: "POST", url: "/sessions", payload: { title: "Test drive", mode: "public" } });
  assert.equal(created.statusCode, 200);
  const session = created.json();
  assert.match(session.id, /^sess_[0-9a-f]+$/);
  assert.equal(session.title, "Test drive");
  assert.equal(session.mode, "public");

  const list = await app.inject({ method: "GET", url: "/sessions" });
  assert.equal(list.statusCode, 200);
  const sessions = list.json().sessions;
  assert.ok(sessions.some((s: any) => s.id === session.id));
});

test("POST /sessions rejects an invalid payload with 400", async () => {
  const res = await app.inject({ method: "POST", url: "/sessions", payload: { title: "", mode: "nope" } });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json().error, "validation_error");
});

test("GET /tiles/* returns the placeholder response", async () => {
  const res = await app.inject({ method: "GET", url: "/tiles/1/2/3" });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().ok, true);
});

test("weatherCodeToSummary maps WMO codes", () => {
  assert.equal(weatherCodeToSummary(0), "Clear sky");
  assert.equal(weatherCodeToSummary(3), "Overcast");
  assert.equal(weatherCodeToSummary(61), "Slight rain");
  assert.equal(weatherCodeToSummary(95), "Thunderstorm");
  assert.equal(weatherCodeToSummary(1234), "Weather code 1234");
  assert.equal(weatherCodeToSummary(null), "Unknown conditions");
});

test("buildWeatherUrl contains the expected query parameters", () => {
  const url = buildWeatherUrl(52.37, 4.9, DEFAULT_WEATHER_BASE_URL);
  assert.ok(url.startsWith(DEFAULT_WEATHER_BASE_URL));
  assert.match(url, /latitude=52\.37/);
  assert.match(url, /longitude=4\.9/);
  assert.match(url, /wind_speed_unit=ms/);
  assert.match(url, /weather_code/);
});
