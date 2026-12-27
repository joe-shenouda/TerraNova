# Terra Nova - Geospatial Intelligence MVP (monorepo)

Project page: [www.shenouda.nl/terranova](https://www.shenouda.nl/terranova/).


[![OpenSSF Scorecard](https://raw.githubusercontent.com/joe-shenouda/joe-shenouda/main/assets/badges/scorecard-TerraNova.svg)](https://securityscorecards.dev/viewer/?uri=github.com/joe-shenouda/TerraNova)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Terra Nova is a runnable MVP foundation for a globe-first geospatial exploration platform: an interactive 3D globe where you can search places, switch layers, scrub a timeline and read results in an info panel - backed by a typed Fastify API, shared contracts and a local PostGIS / Redis / MinIO stack.

![Terra Nova globe with search, layers and info panel](screenshot.png)

![Terra Nova demo: search Amsterdam and load live Open-Meteo weather on the globe](demo.gif)

**Static client demo (Fastify API not deployed):** https://joe-shenouda.github.io/TerraNova/ - a static export of the Next.js client only. GitHub Pages cannot host the Fastify API, so this demo does not call one: place search uses Open-Meteo geocoding (with a local demo index fallback), clicking the globe drops a pin with BigDataCloud reverse geocoding, and weather and USGS earthquakes come directly from Open-Meteo and USGS in your browser. The Fastify API, session store and Docker stack in this repository remain available for full local/full-stack runs.

It is deliberately a foundation, not the finished planet-scale system: the seams are in the right place so real data sources, persistence and streaming can be plugged in next.

## What is in the box

| Part | What it does |
|---|---|
| **Web client** (`apps/web`) | Next.js 16 + React 19 app with a Cesium globe, top bar search, left rail with working sections (Places, Layers, Weather, Social, Timeline), a time slider that moves the clock to 21 June of the selected year, and layer toggles (sun lighting, atmosphere, fog) that update the globe live. Tailwind CSS 4 UI. |
| **API service** (`apps/api`) | Fastify 5 service with CORS, Swagger UI at `/docs` and zod-validated routes (validation errors return 400). Weather comes from Open-Meteo with a labelled fallback; sessions are stored in Postgres when `DATABASE_URL` is set and in memory otherwise. |
| **Shared contracts** (`packages/shared`) | zod schemas and TypeScript types used by both the API and the web client (search, weather, sessions). |
| **UI tokens** (`packages/ui`) | Design tokens consumed by the web client. |
| **Infrastructure** (`infra`) | Docker Compose stack: PostGIS (PostgreSQL), Redis, MinIO object storage and Adminer database browser. |

## API endpoints (MVP)

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | Service health |
| GET | `/search?q=...` | Typed search results |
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

Other scripts: `pnpm -r build` (full production build), `pnpm test` (unit + API tests), `pnpm lint` (TypeScript check for the web app), `pnpm format`.

### Configuration

- Web to API: `NEXT_PUBLIC_API_BASE` (defaults to `http://localhost:4000`).
- Cesium ion token (optional): `NEXT_PUBLIC_CESIUM_ION_TOKEN`. Without it the app runs on Cesium's default token and shows a warning notice; a free token from cesium.com removes the notice.
- API port: `PORT` (defaults to `4000`).
- Sessions: `DATABASE_URL` (for example `postgres://terra:terra@localhost:5432/terra`). When it is set and reachable the API creates the `sessions` table if needed and stores sessions in Postgres; if the database is unreachable it logs a warning and falls back to the in-memory store so the API keeps working.
- Weather: Open-Meteo is used by default (no API key). `WEATHER_API_URL` overrides the forecast endpoint (used by the tests); if the request fails, times out (6 s) or returns unexpected data the endpoint answers with a `source: "fallback"` sample instead of an error.
- Docker credentials (user and password `terra`) are development defaults; replace them for anything real.

## Repo layout

```text
apps/
  web/                  Next.js 16 + React 19 + Cesium globe, Tailwind CSS 4
    src/components/     Globe (layers + timeline), InfoPanel (sections), TopBar, LeftRail, TimeSlider
  api/                  Fastify 5 API with Swagger, zod-validated routes
    src/app.ts          buildApp(): routes, validation, session store wiring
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

## Weather, sessions, layers and timeline

- **Weather (live):** `GET /weather` calls Open-Meteo's `/v1/forecast` endpoint (`current=temperature_2m,relative_humidity_2m,wind_speed_10m,pressure_msl,weather_code`, wind in m/s) and maps the WMO weather code to a readable summary. The response carries `source: "open-meteo"`; when the upstream fails it returns a clearly labelled `source: "fallback"` sample. The Info panel shows a green **live · Open-Meteo** or an amber **fallback sample** badge.
- **Sessions:** `POST /sessions` and `GET /sessions` use the in-memory store by default. With `DATABASE_URL` set, `sessionStore.ts` creates `sessions(id, title, mode, created_at)` in Postgres and persists sessions across restarts; if Postgres cannot be reached the API falls back to memory with a warning.
- **Layer toggles:** the left rail **Layers** section switches sun lighting (day/night terminator), atmosphere glow and distance fog on the Cesium globe immediately.
- **Timeline:** the year slider (1900-2100) sets the globe clock to 21 June of that year, 12:00 UTC, so the sun position and terminator follow the slider. Historical imagery reconstruction remains a stub.

## Tests

```bash
pnpm test          # runs packages/shared and apps/api suites (Node's built-in test runner)
pnpm --filter @terra/web lint   # tsc --noEmit
```

The API tests start a local mock Open-Meteo server and cover: health, search (and 400 on an empty query), live weather mapping, fallback on an unreachable host and on an upstream error status, out-of-range coordinates, session create/list, invalid session payloads (400), the tiles placeholder, the WMO code table and URL building. No network is required to run them.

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
- Weather is live via Open-Meteo with a labelled fallback. Sessions are persisted in Postgres only when `DATABASE_URL` is configured; otherwise they are in memory and reset when the API restarts.
- Search and tiles are still placeholder contracts waiting for real providers.
- The Info panel **Social** and **Timeline** sections describe the seams that are not implemented yet (shared session feeds, historical imagery reconstruction).

## License

MIT - see [LICENSE](LICENSE).

Created by [Joe Shenouda](https://www.shenouda.nl) - [shenouda.nl](https://www.shenouda.nl)
