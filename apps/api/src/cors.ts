export const DEFAULT_ALLOWED_ORIGINS: readonly string[] = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
  "https://joe-shenouda.github.io"
];

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "").toLowerCase();
}

export function parseAllowedOrigins(raw?: string): string[] {
  if (!raw || !raw.trim()) {
    return [...DEFAULT_ALLOWED_ORIGINS];
  }
  const parsed = raw
    .split(",")
    .map(normalizeOrigin)
    .filter((item) => Boolean(item) && item !== "*");
  return parsed.length > 0 ? Array.from(new Set(parsed)) : [...DEFAULT_ALLOWED_ORIGINS];
}

export function isOriginAllowed(origin: string | undefined, allowlist: readonly string[]): boolean {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  return allowlist.some((allowed) => normalizeOrigin(allowed) === normalized);
}
