# Terra Nova — MVP Scaffold (Monorepo)

This repository is a **runnable MVP foundation** for the Terra Nova platform in your specification.  
It is **not** the full planet-scale system yet, but it gives you a clean base with the correct seams:
- Web client: **Next.js + Cesium** globe + UI shell (layers + time slider + info panel).
- API service: **Fastify** with placeholder endpoints for search/weather/sessions/tiles.
- Local infra: **Postgres/PostGIS + Redis + MinIO** via Docker Compose.
- Shared contracts/types via **@terra/shared**.

## Quick start

### Prereqs
- Node.js 20+
- pnpm 8+
- Docker + Docker Compose

### 1) Start infra
```bash
cd infra
docker compose up -d
```

### 2) Install deps and run
```bash
cd ..
pnpm install
pnpm dev
```

- Web: http://localhost:3000  
- API: http://localhost:4000/health  
- API Docs: http://localhost:4000/docs  
- Adminer (DB UI): http://localhost:8080  
- MinIO console: http://localhost:9001 (user: terra / pass: terra-password)

## Repo layout
```
apps/
  web/        Next.js + Cesium globe
  api/        Fastify API service
packages/
  shared/     zod schemas + TS types
  ui/         design tokens (subset)
infra/
  docker-compose.yml (PostGIS/Redis/MinIO/Adminer)
docs/
  architecture.md
  api-contracts.md
```

## How this maps to your spec (MVP coverage)
- CORE-001/CORE-003: globe viewer + seam for imagery/tile services  
- NAV-001: search UI + `/search` endpoint stub  
- DATA-001: weather layer seam + `/weather` endpoint stub  
- SOC-002: collaboration session seam + `/sessions` endpoints (no realtime sync yet)  
- PLAT-001: web baseline client

Next steps: replace `/tiles/*` with real XYZ/WMTS/3D Tiles, add WebSockets, add auth, add ingestion (Kafka/Flink), then neural rendering services.

