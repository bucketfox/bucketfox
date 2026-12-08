import net from "node:net";
import { Client } from "basic-ftp";
import { resolveSafeHost } from "../_netguard";

export interface FtpCreds {
  host: string;
  port: number;
  username: string;
  password: string;
  secure: boolean;
  allowSelfSigned?: boolean;
  basePath: string;
}

export function parseCreds(header: string | null): FtpCreds {
  if (!header) throw new Error("Missing X-Ftp-Creds header");
  return JSON.parse(Buffer.from(header, "base64").toString("utf8")) as FtpCreds;
}

export async function withFtp<T>(creds: FtpCreds, fn: (client: Client) => Promise<T>): Promise<T> {
  // Resolve and check first, then connect to that exact IP (blocks internal addresses).
  const name = String(creds.host ?? "").trim();
  const host = await resolveSafeHost(name);
  const client = new Client();
  client.ftp.verbose = false;
  try {
    await client.access({
      host,
      port: creds.port || 21,
      user: creds.username,
      password: creds.password,
      secure: creds.secure,
      secureOptions: {
        // Verify the certificate unless the user explicitly opted in to self-signed.
        rejectUnauthorized: creds.allowSelfSigned !== true,
        // We connect by IP, so give TLS the hostname for SNI and certificate checks.
        servername: net.isIP(name) ? undefined : name,
      },
    });
    return await fn(client);
  } finally {
    client.close();
  }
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
