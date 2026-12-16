import { createHash } from "node:crypto";

const PAGES_ORIGIN = "https://antonior-eng.github.io";

// Local play only. The published API echoes the Pages origin and no other site.
const DEV_ORIGINS = new Set([
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://localhost:3000",
]);

function originAllowed(origin: string): boolean {
  if (origin === PAGES_ORIGIN) return true;
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  return !published && DEV_ORIGINS.has(origin);
}

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function corsHeaders(request: Request): Headers {
  const headers = new Headers();
  headers.set("cache-control", "no-store");
  headers.set("vary", "Origin");
  const origin = request.headers.get("origin");
  if (origin && originAllowed(origin)) {
    headers.set("access-control-allow-origin", origin);
    headers.set("access-control-allow-methods", "GET, POST, DELETE, OPTIONS");
    headers.set("access-control-allow-headers", "content-type");
    headers.set("access-control-max-age", "86400");
  }
  return headers;
}

export function json(request: Request, status: number, body: unknown): Response {
  const headers = corsHeaders(request);
  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status, headers });
}

export function options(request: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > 2000) throw new HttpError(400, "That request is too large.");
  if (text.trim() === "") return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new HttpError(400, "That request is not valid.");
  }
}

export function clientKey(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  const first = fwd?.split(",")[0]?.trim() ?? "";
  const ip = first || request.headers.get("x-real-ip")?.trim() || "local";
  return createHash("sha256").update(ip.slice(0, 80)).digest("hex");
}

export function field(body: unknown, key: string): unknown {
  if (!body || typeof body !== "object") return undefined;
  return (body as Record<string, unknown>)[key];
}
