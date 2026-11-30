"use client";
import type { SftpConnection } from "./connection";
import type { Entry, ErrorInfo, FileEntry, FolderEntry, Page, StorageProvider, UploadHandle } from "./providers";

export type SftpCreds = {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
  basePath: string;
};

export class SftpProvider implements StorageProvider {
  readonly providerType = "sftp" as const;
  readonly containerName: string;
  readonly endpointLabel: string;
  private creds: SftpCreds;

  constructor(conn: SftpConnection) {
    this.containerName = conn.basePath || "/";
    this.endpointLabel = conn.host;
    this.creds = {
      host: conn.host,
      port: conn.port || 22,
      username: conn.username,
      password: conn.password,
      privateKey: conn.privateKey,
      basePath: conn.basePath || "/",
    };
  }

  private headers(): HeadersInit {
    return {
      "Content-Type": "application/json",
      "X-Sftp-Creds": btoa(JSON.stringify(this.creds)),
    };
  }

  async testConnection(): Promise<void> {
    const res = await fetch("/api/sftp/list", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ path: this.creds.basePath }),
    });
    if (!res.ok) {
      const data = await res.json() as { error?: string };
      throw new Error(data.error || "Connection failed");
    }
  }

  async listPage(prefix: string, _token?: string): Promise<Page> {
    const path = this.joinPath(this.creds.basePath, prefix);
    const res = await fetch("/api/sftp/list", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ path }),
    });
    if (!res.ok) {
      const data = await res.json() as { error?: string };
      throw new Error(data.error || "List failed");
    }
    const data = await res.json() as { entries: { name: string; type: string; size: number; modifyTime: number }[] };
    const folders: FolderEntry[] = [];
    const files: FileEntry[] = [];
    for (const e of data.entries) {
      if (e.name === "." || e.name === "..") continue;
      const key = prefix ? `${prefix}${e.name}${e.type === "d" ? "/" : ""}` : `${e.name}${e.type === "d" ? "/" : ""}`;
      if (e.type === "d") {
        folders.push({ kind: "folder", key, name: e.name });
      } else {
        files.push({ kind: "file", key, name: e.name, size: e.size, modified: e.modifyTime ? new Date(e.modifyTime * 1000) : undefined });
      }
    }
    return { entries: [...folders, ...files] };
  }

  async getObjectUrl(key: string, forceDownload?: boolean): Promise<string> {
    const path = this.joinPath(this.creds.basePath, key);
    const res = await fetch("/api/sftp/download", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ path }),
    });
    if (!res.ok) throw new Error("Failed to fetch file from SFTP");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    if (forceDownload) {
      // Trigger a click on a temporary anchor
      const a = document.createElement("a");
      a.href = url;
      a.download = key.split("/").pop() || "file";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      return "";
    }
    return url;
  }

  async readText(key: string, maxBytes = 512 * 1024): Promise<{ text: string; truncated: boolean }> {
    const path = this.joinPath(this.creds.basePath, key);
    const res = await fetch("/api/sftp/download", {
      method: "POST",
      headers: { ...this.headers() as Record<string, string>, "X-Max-Bytes": String(maxBytes) },
      body: JSON.stringify({ path, maxBytes }),
    });
    if (!res.ok) throw new Error("Failed to read file");
    const text = await res.text();
    return { text: text.slice(0, maxBytes), truncated: text.length >= maxBytes };
  }

  upload(key: string, file: File, onProgress: (loaded: number) => void): UploadHandle {
    const path = this.joinPath(this.creds.basePath, key);
    let xhr: XMLHttpRequest | null = null;
    const done = () => new Promise<void>((resolve, reject) => {
      xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append("file", file);
      formData.append("path", path);
      formData.append("creds", btoa(JSON.stringify(this.creds)));
      xhr.upload.addEventListener("progress", (e) => { if (e.lengthComputable) onProgress(e.loaded); });
      xhr.addEventListener("load", () => {
        if (xhr!.status >= 200 && xhr!.status < 300) resolve();
        else reject(new Error(`Upload failed: HTTP ${xhr!.status}`));
      });
      xhr.addEventListener("error", () => reject(new Error("Upload network error")));
      xhr.open("POST", "/api/sftp/upload");
      xhr.send(formData);
    });
    return { done, abort: () => xhr?.abort() };
  }

  async createFolder(key: string): Promise<void> {
    const path = this.joinPath(this.creds.basePath, key);
    const res = await fetch("/api/sftp/mkdir", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ path }),
    });
    if (!res.ok) {
      const data = await res.json() as { error?: string };
      throw new Error(data.error || "Failed to create folder");
    }
  }

  async listAllKeys(prefix: string): Promise<string[]> {
    const path = this.joinPath(this.creds.basePath, prefix);
    const res = await fetch("/api/sftp/listall", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ path, basePath: this.creds.basePath }),
    });
    if (!res.ok) {
      const data = await res.json() as { error?: string };
      throw new Error(data.error || "Failed to list files");
    }
    const data = await res.json() as { keys: string[] };
    return data.keys;
  }

  async deleteKeys(keys: string[]): Promise<void> {
    const paths = keys.map((k) => this.joinPath(this.creds.basePath, k));
    const res = await fetch("/api/sftp/delete", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ paths }),
    });
    if (!res.ok) {
      const data = await res.json() as { error?: string };
      throw new Error(data.error || "Failed to delete");
    }
  }

  async rename(from: string, to: string): Promise<void> {
    const fromPath = this.joinPath(this.creds.basePath, from);
    const toPath = this.joinPath(this.creds.basePath, to);
    const res = await fetch("/api/sftp/rename", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ from: fromPath, to: toPath }),
    });
    if (!res.ok) {
      const data = await res.json() as { error?: string };
      throw new Error(data.error || "Failed to rename");
    }
  }

  async shareUrl(_key: string, _expiresIn: number): Promise<string> {
    throw new Error("SFTP does not support shareable links");
  }

  supportsShare(): boolean { return false; }

  describeError(err: unknown): ErrorInfo {
    const message = err instanceof Error ? err.message : String(err);
    return { message, maybeCors: false };
  }

  private joinPath(base: string, suffix: string): string {
    if (!suffix) return base.replace(/\/$/, "") || "/";
    return `${base.replace(/\/$/, "")}/${suffix.replace(/^\//, "")}`;
  }
}
