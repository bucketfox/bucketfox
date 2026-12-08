// S3, Azure and GCP credentials never leave this browser. SFTP, WebDAV and FTP
// credentials are sent with each request to this app's own server proxy (not stored).
// "remember" uses localStorage; otherwise sessionStorage (cleared on tab close).

export type ProviderType = "s3" | "azure" | "gcp" | "sftp" | "webdav" | "ftp";

export type S3Connection = {
  provider: "s3";
  label?: string;
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  region: string;
  bucket: string;
  endpoint?: string;
  remember: boolean;
  sessionTimeout?: number; // minutes, 0 = disabled
};

export type AzureConnection = {
  provider: "azure";
  label?: string;
  accountName: string;
  container: string;
  sasToken: string;
  remember: boolean;
  sessionTimeout?: number;
};

export type GcpConnection = {
  provider: "gcp";
  label?: string;
  hmacKey: string;
  hmacSecret: string;
  bucket: string;
  remember: boolean;
  sessionTimeout?: number;
};

export type SftpConnection = {
  provider: "sftp";
  label?: string;
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
  basePath: string;
  remember: boolean;
  sessionTimeout?: number;
};

export type Connection = S3Connection | AzureConnection | GcpConnection | SftpConnection | WebDavConnection | FtpConnection;

const KEY = "bucketfox.connection.v2";
const PROFILES_KEY = "bucketfox.profiles.v1";

function stores(): Storage[] {
  const out: Storage[] = [];
  try { out.push(window.sessionStorage); } catch {}
  try { out.push(window.localStorage); } catch {}
  return out;
}

function isConnection(v: unknown): v is Connection {
  if (!v || typeof v !== "object") return false;
  const c = v as Record<string, unknown>;
  switch (c.provider) {
    case "s3":
      return typeof c.accessKeyId === "string" && typeof c.secretAccessKey === "string" &&
        typeof c.region === "string" && typeof c.bucket === "string";
    case "azure":
      return typeof c.accountName === "string" && typeof c.container === "string" &&
        typeof c.sasToken === "string";
    case "gcp":
      return typeof c.hmacKey === "string" && typeof c.hmacSecret === "string" &&
        typeof c.bucket === "string";
    case "sftp":
      return typeof c.host === "string" && typeof c.username === "string" &&
        typeof c.basePath === "string";
    case "webdav":
      return typeof c.url === "string" && typeof c.username === "string";
    case "ftp":
      return typeof c.host === "string" && typeof c.username === "string";
    default:
      return false;
  }
}

export function loadConnection(): Connection | null {
  for (const store of stores()) {
    try {
      const raw = store.getItem(KEY);
      if (!raw) continue;
      const parsed: unknown = JSON.parse(raw);
      if (isConnection(parsed)) return parsed;
    } catch {}
  }
  return null;
}

export function saveConnection(c: Connection): void {
  clearConnection();
  try {
    (c.remember ? window.localStorage : window.sessionStorage).setItem(KEY, JSON.stringify(c));
  } catch {}
}

export function clearConnection(): void {
  for (const store of stores()) {
    try { store.removeItem(KEY); } catch {}
  }
}

export function connectionDisplayName(c: Connection): string {
  if (c.label) return c.label;
  switch (c.provider) {
    case "s3": return `${c.bucket} (AWS S3)`;
    case "azure": return `${c.container} (Azure)`;
    case "gcp": return `${c.bucket} (GCP)`;
    case "sftp": return `${c.host} (SFTP)`;
    case "webdav": return `${c.url} (WebDAV)`;
    case "ftp": return `${c.host} (FTP)`;
  }
}

export function loadProfiles(): Connection[] {
  try {
    const raw = window.localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(isConnection);
  } catch {
    return [];
  }
}

export function saveProfile(c: Connection): void {
  try {
    const profiles = loadProfiles();
    const name = connectionDisplayName(c);
    const idx = profiles.findIndex((p) => connectionDisplayName(p) === name);
    if (idx >= 0) profiles[idx] = c;
    else profiles.unshift(c);
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles.slice(0, 8)));
  } catch {}
}

export function deleteProfile(name: string): void {
  try {
    const profiles = loadProfiles().filter((p) => connectionDisplayName(p) !== name);
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {}
}

export type WebDavConnection = {
  provider: "webdav";
  label?: string;
  url: string;
  username: string;
  password: string;
  basePath: string;
  remember: boolean;
  sessionTimeout?: number;
};

export type FtpConnection = {
  provider: "ftp";
  label?: string;
  host: string;
  port: number;
  username: string;
  password: string;
  secure: boolean;
  /** FTPS only: accept self-signed / invalid certificates (insecure, opt-in). */
  allowSelfSigned?: boolean;
  basePath: string;
  remember: boolean;
  sessionTimeout?: number;
};
