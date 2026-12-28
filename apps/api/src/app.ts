import Fastify from "fastify";
import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import { z } from "zod";
import {
  CreateSessionRequestSchema,
  ListSessionsResponseSchema,
  SearchResponseSchema
} from "@terra/shared";
import { fetchWeather } from "./weather.ts";
import { searchPlaces, createGeocodeCache } from "./geocode.ts";
import { isOriginAllowed, parseAllowedOrigins } from "./cors.ts";
import { createSessionStore, type SessionStore } from "./sessionStore.ts";

export interface BuildAppOptions {
  /** Base URL for the Open-Meteo forecast endpoint (defaults to the public API). */
  weatherBaseUrl?: string;
  /** Base URL for the Open-Meteo geocoding endpoint (defaults to the public API). */
  geocodeBaseUrl?: string;
  /** Explicit CORS origin allowlist (defaults to ALLOWED_ORIGINS env or localhost + GitHub Pages). */
  allowedOrigins?: string[];
  /** Session store; when omitted a memory store is created (or Postgres if DATABASE_URL is set). */
  sessionStore?: SessionStore;
  /** Set to false to keep the logger quiet in tests. */
  logger?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? true });

  app.setErrorHandler((error, _req, reply) => {
    if (error instanceof z.ZodError) {
      return reply.code(400).send({
        error: "validation_error",
        issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }))
      });
    }
    return reply.send(error);
  });

  const allowedOrigins = options.allowedOrigins ?? parseAllowedOrigins(process.env.ALLOWED_ORIGINS);
  await app.register(cors, {
    origin: (origin, cb) => cb(null, isOriginAllowed(origin, allowedOrigins)),
    credentials: true
  });

  await app.register(swagger, {
    openapi: { info: { title: "Terra Nova API (MVP)", version: "0.3.0" } }
  });
  await app.register(swaggerUI, { routePrefix: "/docs" });

  const store = options.sessionStore ?? await createSessionStore(process.env.DATABASE_URL, (msg) => app.log.warn(msg));
  const geocodeCache = createGeocodeCache();
  app.addHook("onClose", async () => { await store.close(); });

  app.get("/health", async () => ({
    ok: true,
    service: "terra-api",
    version: "0.3.0",
    sessions: store.kind,
    weather: "open-meteo+fallback",
    geocoding: "open-meteo+fallback"
  }));

  app.get("/search", async (req) => {
    const Query = z.object({ q: z.string().min(1).max(200) });
    const { q } = Query.parse(req.query);
    const response = await searchPlaces(q, {
      baseUrl: options.geocodeBaseUrl,
      cache: geocodeCache
    });
    return SearchResponseSchema.parse(response);
  });

  app.get("/weather", async (req) => {
    const Query = z.object({ lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180) });
    const { lat, lon } = Query.parse(req.query);
    return fetchWeather(lat, lon, { baseUrl: options.weatherBaseUrl });
  });

  app.post("/sessions", async (req) => {
    const body = CreateSessionRequestSchema.parse(req.body);
    return store.create(body);
  });

  app.get("/sessions", async () => {
    const sessions = await store.list();
    return ListSessionsResponseSchema.parse({ sessions });
  });

  // Placeholder tile endpoint
  app.get("/tiles/*", async () => ({ ok: true, message: "Tile service placeholder. Implement XYZ/WMTS/3D Tiles here." }));

  return app;
}
