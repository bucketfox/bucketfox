import { Client } from "basic-ftp";

export interface FtpCreds {
  host: string;
  port: number;
  username: string;
  password: string;
  secure: boolean;
  basePath: string;
}

export function parseCreds(header: string | null): FtpCreds {
  if (!header) throw new Error("Missing X-Ftp-Creds header");
  return JSON.parse(Buffer.from(header, "base64").toString("utf8")) as FtpCreds;
}

export async function withFtp<T>(creds: FtpCreds, fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client();
  client.ftp.verbose = false;
  try {
    await client.access({
      host: creds.host,
      port: creds.port || 21,
      user: creds.username,
      password: creds.password,
      secure: creds.secure,
      secureOptions: { rejectUnauthorized: false },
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
