# Terra Nova - Geospatial Intelligence MVP (monorepo)

Terra Nova is a runnable MVP foundation for a globe-first geospatial exploration platform: an interactive 3D globe where you can search places, switch layers, scrub a timeline and read results in an info panel - backed by a typed Fastify API, shared contracts and a local PostGIS / Redis / MinIO stack.

![Terra Nova globe with search, layers and info panel](screenshot.png)

It is deliberately a foundation, not the finished planet-scale system: the seams are in the right place so real data sources, persistence and streaming can be plugged in next.

## What is in the box

| Part | What it does |
|---|---|
| **Web client** (`apps/web`) | Next.js 16 + React 19 app with a Cesium globe, top bar search, left rail of layers, a time slider and a collapsible info panel showing search results and weather for the first hit. Tailwind CSS 4 UI. |
| **API service** (`apps/api`) | Fastify 5 service with CORS, Swagger UI at `/docs` and zod-validated routes. |
| **Shared contracts** (`packages/shared`) | zod schemas and TypeScript types used by both the API and the web client (search, weather, sessions). |
| **UI tokens** (`packages/ui`) | Design tokens consumed by the web client. |
| **Infrastructure** (`infra`) | Docker Compose stack: PostGIS (PostgreSQL), Redis, MinIO object storage and Adminer database browser. |

## API endpoints (MVP)

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | Service health |
| GET | `/search?q=...` | Typed search results |
| GET | `/weather?lat=...&lon=...` | Typed weather response (mock data for now) |
| POST | `/sessions` | Create a session |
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

Other scripts: `pnpm -r build` (full production build), `pnpm lint`, `pnpm format`.

### Configuration

- Web to API: `NEXT_PUBLIC_API_BASE` (defaults to `http://localhost:4000`).
- Cesium ion token (optional): `NEXT_PUBLIC_CESIUM_ION_TOKEN`. Without it the app runs on Cesium's default token and shows a warning notice; a free token from cesium.com removes the notice.
- API port: `PORT` (defaults to `4000`).
- Docker credentials (user and password `terra`) are development defaults; replace them for anything real.

## Repo layout

```text
apps/
  web/                  Next.js 16 + React 19 + Cesium globe, Tailwind CSS 4
  api/                  Fastify 5 API with Swagger, zod-validated routes
packages/
  shared/               zod schemas + TypeScript types
  ui/                   design tokens
infra/
  docker-compose.yml    PostGIS, Redis, MinIO, Adminer
docs/
  architecture.md       how the MVP grows (gateway, streaming, AI inference)
  api-contracts.md      endpoint list
```

## Tech stack

Next.js 16, React 19, Cesium, Tailwind CSS 4, TypeScript 7; Fastify 5, @fastify/swagger 9, @fastify/swagger-ui 6, zod 4; pnpm workspaces; Docker Compose (PostGIS, Redis, MinIO).

## Notes

- The web build runs `next build --webpack` because `next.config.mjs` contains a custom `webpack()` config for Cesium, and Next 16's default Turbopack rejects a webpack config without a `turbopack` key.
- Weather and session storage are in-memory mocks; restarting the API resets sessions.
- Search, weather and tiles are placeholder contracts waiting for real providers.

## License

MIT - see [LICENSE](LICENSE).

Created by [Joe Shenouda](https://www.shenouda.nl) - [shenouda.nl](https://www.shenouda.nl)
