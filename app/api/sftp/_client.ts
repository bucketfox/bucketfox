// Shared SFTP helper used by all /api/sftp/* routes (Node.js runtime only).
import SftpClient from "ssh2-sftp-client";
import path from "path";
import { resolveSafeHost } from "../_netguard";

export type SftpCreds = {
  host: string;
  port?: number;
  username: string;
  password?: string;
  privateKey?: string;
  basePath: string;
};

export async function withSftp<T>(creds: SftpCreds, fn: (sftp: SftpClient) => Promise<T>): Promise<T> {
  // Resolve and check first, then connect to that exact IP (blocks internal addresses).
  const host = await resolveSafeHost(String(creds.host ?? ""));
  const sftp = new SftpClient();
  try {
    await sftp.connect({
      host,
      port: creds.port ?? 22,
      username: creds.username,
      password: creds.password || undefined,
      privateKey: creds.privateKey || undefined,
      readyTimeout: 15_000,
    });
    return await fn(sftp);
  } finally {
    await sftp.end().catch(() => {});
  }
}

export function parseCreds(header: string | null): SftpCreds {
  if (!header) throw new Error("Missing X-Sftp-Creds header");
  try {
    return JSON.parse(Buffer.from(header, "base64").toString("utf8")) as SftpCreds;
  } catch {
    throw new Error("Invalid credentials header");
  }
}

/** Prevents path traversal: ensures resolved path stays inside basePath. */
export function safePath(basePath: string, relative: string): string {
  const base = path.posix.resolve("/", basePath);
  const full = path.posix.resolve(base, relative);
  if (!full.startsWith(base)) throw new Error("Path traversal blocked");
  return full;
}

/** Relative key (from basePath) for a full SFTP path, used in listall. */
export function relativeKey(basePath: string, fullPath: string, isDir: boolean): string {
  const base = basePath.replace(/\/$/, "");
  const rel = fullPath.startsWith(base + "/") ? fullPath.slice(base.length + 1) : fullPath;
  return isDir ? rel + "/" : rel;
}
