import type { NextConfig } from "next";

const CSP = [
  "default-src 'self'",
  // Next.js needs unsafe-inline for its runtime scripts & styles
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  // Allow browser → S3 / Azure / GCP / any S3-compatible endpoint directly
  "connect-src 'self' https: wss:",
  // Blob URLs for SFTP file previews; data: for inline images
  "img-src 'self' blob: data: https:",
  "media-src 'self' blob: https:",
  // PDF preview in <iframe>, blob URLs for SFTP
  "frame-src 'self' blob: https:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "X-Frame-Options",           value: "DENY" },
  { key: "X-Content-Type-Options",    value: "nosniff" },
  { key: "X-DNS-Prefetch-Control",    value: "on" },
  { key: "Referrer-Policy",           value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy",        value: "camera=(), microphone=(), geolocation=()" },
  // HSTS: trust HTTPS for 2 years, include subdomains
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Content-Security-Policy",   value: CSP },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["ssh2-sftp-client", "ssh2", "cpu-features", "webdav", "basic-ftp"],
  async headers() {
    return [{ source: "/(.*)", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
