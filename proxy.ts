import { type NextRequest, NextResponse } from "next/server";

// Simple in-memory sliding-window rate limiter for SFTP API routes.
// Works correctly on single-instance deployments (Railway, Render, VPS).
// For multi-instance / serverless: replace with Redis-backed rate limiting.

const store = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 30;  // per IP per window

// Clean up stale entries every 5 minutes to avoid unbounded memory growth
let lastCleanup = Date.now();
function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < 5 * 60_000) return;
  lastCleanup = now;
  for (const [key, val] of store) {
    if (now > val.resetAt) store.delete(key);
  }
}

function getIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only apply rate limiting to SFTP API routes
  if (!pathname.startsWith("/api/sftp") && !pathname.startsWith("/api/webdav") && !pathname.startsWith("/api/ftp")) {
    return NextResponse.next();
  }

  cleanup();

  const ip = getIp(request);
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
      }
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
