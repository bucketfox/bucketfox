import { createClient } from "webdav";
import type { WebDAVClient } from "webdav";

export interface WebDavCreds {
  url: string;
  username: string;
  password: string;
  basePath: string;
}

export function parseCreds(header: string | null): WebDavCreds {
  if (!header) throw new Error("Missing X-Webdav-Creds header");
  return JSON.parse(Buffer.from(header, "base64").toString("utf8")) as WebDavCreds;
}

export function getClient(creds: WebDavCreds): WebDAVClient {
  return createClient(creds.url, {
    username: creds.username,
    password: creds.password,
  });
}

export function joinPath(base: string, suffix: string): string {
  if (!suffix) return base.replace(/\/$/, "") || "/";
  return `${base.replace(/\/$/, "")}/${suffix.replace(/^\//, "")}`;
}

export function relativeKey(basePath: string, fullPath: string): string {
  const bp = basePath.replace(/\/$/, "");
  const rel = fullPath.startsWith(bp) ? fullPath.slice(bp.length) : fullPath;
  return rel.replace(/^\//, "");
}
