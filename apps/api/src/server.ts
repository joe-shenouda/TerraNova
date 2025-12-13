import Fastify from "fastify";
import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import { z } from "zod";
import {
  CreateSessionRequestSchema,
  ListSessionsResponseSchema,
  SearchResponseSchema,
  WeatherResponseSchema
} from "@terra/shared";

const app = Fastify({ logger: true });

await app.register(cors, { origin: true, credentials: true });

await app.register(swagger, {
  openapi: { info: { title: "Terra Nova API (MVP)", version: "0.0.1" } }
});
await app.register(swaggerUI, { routePrefix: "/docs" });

app.get("/health", async () => ({ ok: true, service: "terra-api", version: "0.0.1" }));

app.get("/search", async (req) => {
  const Query = z.object({ q: z.string().min(1).max(200) });
  const { q } = Query.parse(req.query);

  return SearchResponseSchema.parse({
    query: q,
    results: [
      { id: "place:ams", name: "Amsterdam", kind: "place", lat: 52.3676, lon: 4.9041, country: "NL" },
      { id: "poi:eiffel", name: "Eiffel Tower", kind: "poi", lat: 48.8584, lon: 2.2945, country: "FR", admin: "Paris" }
    ]
  });
});

app.get("/weather", async (req) => {
  const Query = z.object({ lat: z.coerce.number(), lon: z.coerce.number() });
  const { lat, lon } = Query.parse(req.query);

  return WeatherResponseSchema.parse({
    lat,
    lon,
    timestamp: new Date().toISOString(),
    summary: "Partly cloudy (mock)",
    temperatureC: 12.3,
    windMps: 5.4,
    humidityPct: 76,
    pressureHpa: 1012
  });
});

const sessions = new Map<string, any>();

app.post("/sessions", async (req) => {
  const body = CreateSessionRequestSchema.parse(req.body);
  const id = `sess_${Math.random().toString(16).slice(2)}`;
  const s = { id, title: body.title, mode: body.mode, createdAt: new Date().toISOString() };
  sessions.set(id, s);
  return s;
});

app.get("/sessions", async () => {
  return ListSessionsResponseSchema.parse({ sessions: Array.from(sessions.values()) });
});

// Placeholder tile endpoint
app.get("/tiles/*", async () => ({ ok: true, message: "Tile service placeholder. Implement XYZ/WMTS/3D Tiles here." }));

const port = Number(process.env.PORT ?? 4000);
await app.listen({ port, host: "0.0.0.0" });
