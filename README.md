# Terra Nova - Geospatial Intelligence MVP (monorepo)

**Windows desktop app:** download the desktop build from the [latest release](https://github.com/joe-shenouda/TerraNova/releases/latest) (TerraNova-Setup-0.3.0.exe installer, plus a portable TerraNova.exe). It wraps the same app in a native Tauri window using WebView2. Builds are unsigned while code-signing certificate secrets are not configured, so Windows SmartScreen may show an "Unknown publisher" warning; verify the SHA-256 against SHA256SUMS-desktop.txt.

Project page: [www.shenouda.nl/terranova](https://www.shenouda.nl/terranova/).

[![OpenSSF Scorecard](https://raw.githubusercontent.com/joe-shenouda/joe-shenouda/main/assets/badges/scorecard-TerraNova.svg)](https://securityscorecards.dev/viewer/?uri=github.com/joe-shenouda/TerraNova)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Terra Nova is a runnable MVP foundation for a globe-first geospatial exploration platform: a 3D Earth Studio with keyless HD satellite basemaps, real 3D elevation terrain, NASA night city lights, an Explore 3D vista gallery, a 24-hour solar-time scrubber and an info panel for live weather and USGS earthquakes - backed by a typed Fastify API with live Open-Meteo geocoding search, shared contracts and a local PostGIS / Redis / MinIO stack.

![Terra Nova 3D Earth Studio with the Satellite HD basemap and Explore 3D gallery](screenshot.png)

![Terra Nova demo: fly to Amsterdam, open the Explore 3D gallery, tilt into 3D terrain at the Matterhorn and switch to the dark basemap](demo.gif)

**Static client demo (Fastify API not deployed):** https://www.shenouda.nl/terranova/studio/ - a static export of the Next.js client only. The static host does not run the Fastify API, so this demo does not call one: place search uses Open-Meteo geocoding (with a local demo index fallback), clicking the globe drops a pin with BigDataCloud reverse geocoding, basemap and terrain tiles come from keyless Esri imagery and elevation services (Sentinel-2 via EOX, night lights from NASA GIBS), and weather and USGS earthquakes come directly from Open-Meteo and USGS in your browser. The Fastify API, session store and Docker stack in this repository remain available for full local/full-stack runs.

It is deliberately a foundation, not the finished planet-scale system: the seams are in the right place so real data sources, persistence and streaming can be plugged in next.

## What is in the box

| Part | What it does |
|---|---|
| **Web client** (`apps/web`) | Next.js 16 + React 19 3D Earth Studio on Cesium: keyless Satellite HD, Sentinel-2, Topographic and Dark Intel basemaps; real 3D elevation terrain; NASA night city lights and boundary/road overlays; an Explore 3D vista gallery (Matterhorn, Amsterdam, Grand Canyon, Mount Fuji, Manhattan, Palm Jumeirah, Giza, Rio); floating camera controls with live cursor telemetry; a 24-hour Solar Time scrubber; and a side panel for Places & Search, Basemaps & 3D Layers, Live Weather and Solar & Day/Night. Tailwind CSS 4 UI. |
| **API service** (`apps/api`) | Fastify 5 service with an explicit CORS allowlist (`ALLOWED_ORIGINS`), Swagger UI at `/docs` and zod-validated routes (validation errors return 400). Search uses Open-Meteo geocoding with a 5-minute cache and an offline fallback dataset; weather comes from Open-Meteo with a labelled fallback; sessions are stored in Postgres when `DATABASE_URL` is set and in memory otherwise. |
| **Shared contracts** (`packages/shared`) | zod schemas and TypeScript types used by both the API and the web client (search, weather, sessions). |
| **UI tokens** (`packages/ui`) | Design tokens consumed by the web client. |
| **Infrastructure** (`infra`) | Docker Compose stack: PostGIS (PostgreSQL), Redis, MinIO object storage and Adminer database browser. |

## API endpoints (MVP)

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | Service health |
| GET | `/search?q=...` | Place search via Open-Meteo geocoding: 5-minute cache, `lat, lon` coordinate parsing, offline fallback dataset |
| GET | `/weather?lat=...&lon=...` | Current weather from Open-Meteo (no key); falls back to a labelled sample when unreachable |
| POST | `/sessions` | Create a session (Postgres when `DATABASE_URL` is set, otherwise in memory) |
| GET | `/sessions` | List sessions |
| GET | `/tiles/*` | Placeholder for a future tile service |

Contracts live in `packages/shared/src/contracts.ts`; more detail in `docs/api-contracts.md` and `docs/architecture.md`.

## Quick start

Prerequisites: Node.js 20.9+, pnpm 8+ (pnpm 10 works) and - optionally - Docker with Docker Compose.

```bash
# 1. start local infra (optional if you only want web + API)
cd infra
docker compose up -d
cd ..

# 2. install and run everything in dev mode
pnpm install
pnpm dev
```

| Service | URL |
|---|---|
| Web (Next.js) | http://localhost:3000 |
| API (Fastify) | http://localhost:4000 |
| API health | http://localhost:4000/health |
| API docs (Swagger UI) | http://localhost:4000/docs |
| Adminer (DB UI) | http://localhost:8080 |
| MinIO console | http://localhost:9001 (user `terra`, password `terra-password`) |

The web `dev` and `build` scripts first copy Cesium's static assets (workers, widgets, textures) into `apps/web/public/cesium` via `apps/web/scripts/copy-cesium.mjs`, so the globe renders without manual setup.

Other scripts: `pnpm -r build` (full production build), `pnpm test` (shared, API and web tests), `pnpm lint` (TypeScript check for the web app), `pnpm format`.

### Configuration

- Web to API: `NEXT_PUBLIC_API_BASE` (defaults to `http://localhost:4000`).
- API CORS: `ALLOWED_ORIGINS` (comma-separated origins; defaults to `http://localhost:3000`, `http://localhost:5173`, `http://127.0.0.1:3000`, `http://127.0.0.1:5173` and `https://joe-shenouda.github.io`; a `*` entry is ignored).
- Geocoding: Open-Meteo geocoding is used by default; `GEOCODE_API_URL` overrides the endpoint (used by the tests). Results are cached for 5 minutes and the endpoint falls back to a small offline place list when the upstream fails or times out (5 s).
- Cesium ion token (optional): `NEXT_PUBLIC_CESIUM_ION_TOKEN`. Without it the app runs on Cesium's default token and shows a warning notice; a free token from cesium.com removes the notice.
- API port: `PORT` (defaults to `4000`).
- Sessions: `DATABASE_URL` (for example `postgres://terra:terra@localhost:5432/terra`). When it is set and reachable the API creates the `sessions` table if needed and stores sessions in Postgres; if the database is unreachable it logs a warning and falls back to the in-memory store so the API keeps working.
- Weather: Open-Meteo is used by default (no API key). `WEATHER_API_URL` overrides the forecast endpoint (used by the tests); if the request fails, times out (6 s) or returns unexpected data the endpoint answers with a `source: "fallback"` sample instead of an error.
- Docker credentials (user and password `terra`) are development defaults; replace them for anything real.

## Repo layout

```text
apps/
  web/                  Next.js 16 + React 19 + Cesium 3D Earth Studio, Tailwind CSS 4
    src/components/     Globe (imagery, terrain, overlays), InfoPanel (sections + Explore 3D), TopBar, LeftRail, TimeSlider, CameraControls
    src/lib/imagery.ts  basemaps, overlays, terrain and the Explore 3D destinations
    src/lib/geocode.ts  browser-side Open-Meteo geocoding and reverse geocoding helpers
    tests/imagery.test.mjs  node:test checks for basemaps, destinations and formatters
  api/                  Fastify 5 API with Swagger, zod-validated routes
    src/app.ts          buildApp(): routes, validation, CORS, session store wiring
    src/cors.ts         ALLOWED_ORIGINS allowlist parsing and origin check
    src/geocode.ts      Open-Meteo geocoding client, 5-minute cache, offline fallback places
    src/weather.ts      Open-Meteo client, WMO code table, fallback sample
    src/sessionStore.ts memory + Postgres session stores
    test/api.test.ts    node:test suite using Fastify inject (no network needed)
packages/
  shared/               zod schemas + TypeScript types
    test/contracts.test.ts  schema tests
  ui/                   design tokens
infra/
  docker-compose.yml    PostGIS, Redis, MinIO, Adminer
docs/
  architecture.md       how the MVP grows (gateway, streaming, AI inference)
  api-contracts.md      endpoint list
Dockerfile.api          API image (Node 24, runs TypeScript natively)
Dockerfile.web          web image (Next.js production build)
```

## Search, basemaps, terrain, weather and solar time

- **Search (live):** `GET /search?q=...` calls the Open-Meteo geocoding API (`count=8`, 5 s timeout), caches results for 5 minutes, parses `lat, lon` queries straight to a coordinate and falls back to a small offline place list. In the UI, Enter in the top-bar search (or **Fly To**) flies the 3D camera to the result and drops a terrain-clamped pin.
- **Basemaps and 3D terrain:** the top bar switches between **Satellite HD** (Esri/Maxar World Imagery, zoom 19), **Sentinel-2** cloudless (EOX/ESA Copernicus), **Topographic** (Esri) and **Dark Intel** (Esri Dark Gray Canvas). Elevation comes from Esri's keyless WorldElevation3D terrain; when `NEXT_PUBLIC_CESIUM_ION_TOKEN` is set the globe upgrades to Cesium World Terrain and OSM 3D buildings. Overlays toggle **Boundaries & Place Labels**, **Roads & Transport**, **NASA GIBS VIIRS night city lights** and the USGS earthquake layer; clicking an earthquake opens an epicentre card.
- **Explore 3D and camera controls:** the **Explore 3D** gallery flies to eight curated vistas (Matterhorn, Amsterdam Canal Ring, Grand Canyon, Mount Fuji, Manhattan, Palm Jumeirah, Pyramids of Giza, Sugarloaf Rio). Floating controls add zoom, 3D tilt toggle, cinematic orbit, reset home and a live cursor lat/lon/altitude readout.
- **Weather (live):** `GET /weather` calls Open-Meteo's `/v1/forecast` endpoint (`current=temperature_2m,relative_humidity_2m,wind_speed_10m,pressure_msl,weather_code`, wind in m/s) and maps the WMO weather code to a readable summary. The response carries `source: "open-meteo"`; when the upstream fails it returns a clearly labelled `source: "fallback"` sample. The Info panel shows a green **live · Open-Meteo** or an amber **fallback sample** badge.
- **Sessions:** `POST /sessions` and `GET /sessions` use the in-memory store by default. With `DATABASE_URL` set, `sessionStore.ts` creates `sessions(id, title, mode, created_at)` in Postgres and persists sessions across restarts; if Postgres cannot be reached the API falls back to memory with a warning.
- **Solar time:** the bottom scrubber sets a 24-hour UTC clock with Play/Pause daylight sweep, seasonal sun angles and **Live Now**, so the day/night terminator and night lights follow the chosen time. Sun lighting, atmosphere and fog toggles stay on the left rail.

## Tests

```bash
pnpm test          # runs the shared, API and web suites (Node's built-in test runner)
pnpm --filter @terra/web lint   # tsc --noEmit
```

The API tests start local mock Open-Meteo weather and geocoding servers and cover: health, CORS allowlist behaviour, search (and 400 on an empty query), geocoding response mapping, the 5-minute cache, `lat, lon` coordinate parsing, the offline fallback dataset, live weather mapping, fallback on an unreachable host and on an upstream error status, out-of-range coordinates, session create/list, invalid session payloads (400), the tiles placeholder, the WMO code table and URL building. The web package runs `node --test tests/*.test.mjs` (imagery and geocoding helpers). No network is required to run them.

## Docker

```bash
# API on http://localhost:4000
docker build -f Dockerfile.api -t terra-api .
docker run --rm -p 4000:4000 terra-api
# with Postgres sessions (for example the docker-compose PostGIS instance):
docker run --rm -p 4000:4000 -e DATABASE_URL=postgres://terra:terra@host.docker.internal:5432/terra terra-api

# Web on http://localhost:3000 (bakes the API URL into the client bundle at build time)
docker build -f Dockerfile.web --build-arg NEXT_PUBLIC_API_BASE=http://localhost:4000 -t terra-web .
docker run --rm -p 3000:3000 terra-web
```

## Tech stack

Next.js 16, React 19, Cesium, Tailwind CSS 4, TypeScript 7; Fastify 5, @fastify/swagger 9, @fastify/swagger-ui 6, zod 4; pnpm workspaces; Docker Compose (PostGIS, Redis, MinIO).

## Roadmap

- **Real data layers:** plug live weather radar, day/night and traffic layers into the existing layer rail.
- **Persistent workspaces:** store places, layers and timeline state in PostGIS so sessions can be resumed and shared.
- **Hosted API:** deploy the Fastify API with managed Postgres so the Pages demo moves from demo mode to live data.
- **Analysis tools:** distance/area measurement, entity tracks over time and GeoJSON/KML case-map export.

## Notes

- The web build runs `next build --webpack` because `next.config.mjs` contains a custom `webpack()` config for Cesium, and Next 16's default Turbopack rejects a webpack config without a `turbopack` key.
- Weather and place search are live via Open-Meteo with labelled fallbacks. Sessions are persisted in Postgres only when `DATABASE_URL` is configured; otherwise they are in memory and reset when the API restarts.
- The `/tiles/*` endpoint is still a placeholder contract waiting for a real provider.
- All basemaps, terrain and overlays use keyless HTTPS tile services (Esri, EOX, NASA GIBS); set `NEXT_PUBLIC_CESIUM_ION_TOKEN` to upgrade to Cesium World Terrain and OSM 3D buildings.

## License

MIT - see [LICENSE](LICENSE).

Created by [Joe Shenouda](https://www.shenouda.nl) - [shenouda.nl](https://www.shenouda.nl)
