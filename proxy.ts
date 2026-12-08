import { type NextRequest, NextResponse } from "next/server";

// Guards the server-side proxy routes (SFTP, WebDAV, FTP):
//   1. Origin check: only this site (or BUCKETFOX_ALLOWED_ORIGINS) may call them.
//   2. Rate limit: 30 requests per client IP per minute (BUCKETFOX_RATE_LIMIT_PER_MIN).
//
// The rate limiter is in memory, so it is exact on a single instance (Railway, Render,
// VPS, desktop app). On serverless or multi-instance hosts each instance counts on its
// own, so the limit is per instance. Use a shared store (e.g. Redis) if you need a
// global limit there.

const PROXY_PREFIXES = ["/api/sftp", "/api/webdav", "/api/ftp"];

/** Non-negative integer from the environment; missing or invalid values use the default. */
function intEnv(name: string, fallback: number): number {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

const store = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000; // 1 minute
// Per IP per window. BUCKETFOX_RATE_LIMIT_PER_MIN=0 turns it off (the desktop app does).
const MAX_REQUESTS = intEnv("BUCKETFOX_RATE_LIMIT_PER_MIN", 30);

// Clean up stale entries every 5 minutes to avoid unbounded memory growth.
let lastCleanup = Date.now();
function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < 5 * 60_000) return;
  lastCleanup = now;
  for (const [key, val] of store) {
    if (now > val.resetAt) store.delete(key);
  }
}

/**
 * Client IP that a visitor cannot fake.
 *
 * X-Forwarded-For is a list: anything the client sent comes first, and each proxy
 * appends the address it saw. The left-most entry is therefore attacker-controlled;
 * the trustworthy one is added by your own proxy, counted from the right.
 * TRUSTED_PROXY_HOPS (default 1) is how many proxies sit in front of the app:
 * 1 for Railway / Render / Vercel / a single nginx, 0 when the app is exposed directly.
 */
function getClientIp(req: NextRequest): string {
  const hops = intEnv("TRUSTED_PROXY_HOPS", 1);
  if (hops > 0) {
    const chain = (req.headers.get("x-forwarded-for") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const ip = chain[chain.length - hops];
    if (ip) return ip;
    // Some platforms set only X-Real-IP, overwriting any client value.
    const real = req.headers.get("x-real-ip")?.trim();
    if (real) return real;
  }
  return "direct";
}

function allowedOrigins(): string[] {
  // SFTP_ALLOWED_ORIGINS is the older name, still accepted.
  const raw = process.env.BUCKETFOX_ALLOWED_ORIGINS ?? process.env.SFTP_ALLOWED_ORIGINS ?? "";
  return raw
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

/**
 * Blocks other websites from using this server as a proxy through a visitor's browser.
 * With BUCKETFOX_ALLOWED_ORIGINS set, the Origin header must be one of those. Without it,
 * a request that carries an Origin must come from this same site.
 */
function originAllowed(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const list = allowedOrigins();
  if (list.length) return origin !== null && list.includes(origin);
  if (!origin) return true; // same-origin GETs and non-browser clients send none
  try {
    // Host only: X-Forwarded-Host can be set by the client.
    const host = req.headers.get("host") ?? req.nextUrl.host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!PROXY_PREFIXES.some((p) => pathname.startsWith(p))) return NextResponse.next();

  if (!originAllowed(request)) {
    return NextResponse.json({ error: "This origin is not allowed to use the proxy." }, { status: 403 });
  }

  if (MAX_REQUESTS === 0) return NextResponse.next();

  cleanup();

  const ip = getClientIp(request);
  const now = Date.now();
  let record = store.get(ip);

  if (!record || now > record.resetAt) {
    record = { count: 0, resetAt: now + WINDOW_MS };
    store.set(ip, record);
  }

  record.count++;
  const remaining = Math.max(0, MAX_REQUESTS - record.count);
  const reset = Math.ceil((record.resetAt - now) / 1000);

  if (record.count > MAX_REQUESTS) {
    return NextResponse.json(
      { error: "Too many requests. Please wait before retrying." },
      {
        status: 429,
        headers: {
          "Retry-After": String(reset),
          "X-RateLimit-Limit": String(MAX_REQUESTS),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(reset),
        },
      },
    );
  }

  const response = NextResponse.next();
  response.headers.set("X-RateLimit-Limit", String(MAX_REQUESTS));
  response.headers.set("X-RateLimit-Remaining", String(remaining));
  response.headers.set("X-RateLimit-Reset", String(reset));
  return response;
}

export const config = {
  matcher: ["/api/sftp/:path*", "/api/webdav/:path*", "/api/ftp/:path*"],
};
