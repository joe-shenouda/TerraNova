import { z } from "zod";

/** Shared API contracts (MVP). Expand to OpenAPI/GraphQL later. */

export const SearchResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(["place", "poi", "coordinate"]),
  lat: z.number(),
  lon: z.number(),
  country: z.string().optional(),
  admin: z.string().optional(),
});

export const SearchResponseSchema = z.object({
  query: z.string(),
  results: z.array(SearchResultSchema),
});

export const WeatherResponseSchema = z.object({
  lat: z.number(),
  lon: z.number(),
  timestamp: z.string(),
  summary: z.string(),
  temperatureC: z.number(),
  windMps: z.number(),
  humidityPct: z.number(),
  pressureHpa: z.number(),
  source: z.string().optional(),
});

export const CreateSessionRequestSchema = z.object({
  title: z.string().min(1).max(80),
  mode: z.enum(["public", "private", "classroom", "webinar"]).default("private"),
});

export const SessionSchema = z.object({
  id: z.string(),
  title: z.string(),
  mode: z.string(),
  createdAt: z.string(),
});

export const ListSessionsResponseSchema = z.object({
  sessions: z.array(SessionSchema),
});

export type SearchResponse = z.infer<typeof SearchResponseSchema>;
export type WeatherResponse = z.infer<typeof WeatherResponseSchema>;
export type CreateSessionRequest = z.infer<typeof CreateSessionRequestSchema>;
export type Session = z.infer<typeof SessionSchema>;
