import { createClient } from "webdav";
import type { WebDAVClient } from "webdav";
import { assertSafeUrl, guardedHttpAgent, guardedHttpsAgent } from "../_netguard";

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

/**
 * Checks the URL, then uses HTTP agents that re-check every connection the client makes,
 * so redirects or DNS changes cannot reach internal addresses.
 */
export async function getClient(creds: WebDavCreds): Promise<WebDAVClient> {
  const url = await assertSafeUrl(String(creds.url ?? ""));
  return createClient(url.toString(), {
    username: creds.username,
    password: creds.password,
    httpAgent: guardedHttpAgent,
    httpsAgent: guardedHttpsAgent,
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
