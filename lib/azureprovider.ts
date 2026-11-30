"use client";
import { BlobServiceClient, ContainerClient } from "@azure/storage-blob";
import type { AzureConnection } from "./connection";
import type { Entry, ErrorInfo, FileEntry, FolderEntry, Page, StorageProvider, UploadHandle } from "./providers";

export class AzureProvider implements StorageProvider {
  readonly providerType = "azure" as const;
  readonly containerName: string;
  readonly endpointLabel: string;
  private containerClient: ContainerClient;

  constructor(conn: AzureConnection) {
    this.containerName = conn.container;
    this.endpointLabel = `${conn.accountName}.blob.core.windows.net`;

    const sas = conn.sasToken.startsWith("?") ? conn.sasToken.slice(1) : conn.sasToken;
    const url = `https://${conn.accountName}.blob.core.windows.net/${conn.container}?${sas}`;
    this.containerClient = new ContainerClient(url);
  }

  async testConnection(): Promise<void> {
    // List one item to verify credentials
    const iter = this.containerClient.listBlobsByHierarchy("/");
    await iter.next();
  }

  async listPage(prefix: string, token?: string): Promise<Page> {
    const folders: FolderEntry[] = [];
    const files: FileEntry[] = [];

    const iter = this.containerClient
      .listBlobsByHierarchy("/", { prefix: prefix || undefined })
      .byPage({ maxPageSize: 1000, continuationToken: token });

    const page = await iter.next();
    if (page.done) return { entries: [] };

    const segment = page.value;
    for (const item of segment.segment.blobPrefixes ?? []) {
      const name = this.baseName(item.name, prefix);
      if (name) folders.push({ kind: "folder", key: item.name, name });
    }
    for (const blob of segment.segment.blobItems) {
      const name = this.baseName(blob.name, prefix);
      if (name) {
        files.push({
          kind: "file",
          key: blob.name,
          name,
          size: blob.properties.contentLength ?? 0,
          modified: blob.properties.lastModified,
        });
      }
    }
    return {
      entries: [...folders, ...files],
      nextToken: segment.continuationToken || undefined,
    };
  }

  async getObjectUrl(key: string, forceDownload?: boolean): Promise<string> {
    // The containerClient URL already has the SAS token; just append the blob name
    const blobClient = this.containerClient.getBlobClient(key);
    const url = blobClient.url;
    if (forceDownload) {
      return url + (url.includes("?") ? "&" : "?") + `rscd=${encodeURIComponent(`attachment; filename*=UTF-8''${encodeURIComponent(key.split("/").pop() || "file")}`)}`;
    }
    return url;
  }

  async readText(key: string, maxBytes = 512 * 1024): Promise<{ text: string; truncated: boolean }> {
    const blobClient = this.containerClient.getBlobClient(key);
    const response = await blobClient.download(0, maxBytes);
    const body = response.blobBody;
    if (!body) return { text: "", truncated: false };
    const buffer = await body;
    const bytes = await buffer.arrayBuffer();
    const text = new TextDecoder().decode(bytes);
    const total = response.contentLength ?? text.length;
    return { text, truncated: total > maxBytes };
  }

  upload(key: string, file: File, onProgress: (loaded: number) => void): UploadHandle {
    const blockBlobClient = this.containerClient.getBlockBlobClient(key);
    const abortController = new AbortController();
    const done = async () => {
      await blockBlobClient.uploadBrowserData(file, {
        abortSignal: abortController.signal,
        blobHTTPHeaders: { blobContentType: file.type || undefined },
        onProgress: (progress) => onProgress(progress.loadedBytes),
        maxSingleShotSize: 4 * 1024 * 1024,
        concurrency: 4,
        blockSize: 8 * 1024 * 1024,
      });
    };
    return { done, abort: () => abortController.abort() };
  }

  async createFolder(key: string): Promise<void> {
    const blobClient = this.containerClient.getBlockBlobClient(key);
    await blobClient.upload("", 0, { blobHTTPHeaders: { blobContentType: "application/x-directory" } });
  }

  async listAllKeys(prefix: string): Promise<string[]> {
    const keys: string[] = [];
    for await (const blob of this.containerClient.listBlobsFlat({ prefix })) {
      keys.push(blob.name);
    }
    return keys;
  }

  async deleteKeys(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.containerClient.getBlobClient(key).delete()));
  }

  async rename(from: string, to: string): Promise<void> {
    const srcClient = this.containerClient.getBlobClient(from);
    const dstClient = this.containerClient.getBlobClient(to);
    // Azure: copy + delete (no native rename)
    await dstClient.syncCopyFromURL(srcClient.url);
    await srcClient.delete();
  }

  async shareUrl(key: string, _expiresIn: number): Promise<string> {
    // With SAS token, the blob URL already has access — return it.
    // For custom expiry the caller would need account-level SAS generation (server-side only).
    return this.containerClient.getBlobClient(key).url;
  }

  supportsShare(): boolean { return true; }

  describeError(err: unknown): ErrorInfo {
    const e = err as { name?: string; message?: string; statusCode?: number };
    const message = e?.message ?? String(err);
    if (/failed to fetch|networkerror|load failed/i.test(message))
      return { message: "Network error. Check CORS settings on your Azure Storage account.", maybeCors: true };
    if (e?.statusCode === 403) return { message: "Access denied. Check SAS token permissions.", maybeCors: false };
    if (e?.statusCode === 404) return { message: "Container not found.", maybeCors: false };
    if (/expired|expiry/i.test(message)) return { message: "SAS token has expired. Generate a new one.", maybeCors: false };
    return { message: message || "Azure storage error.", maybeCors: false };
  }

  private baseName(key: string, prefix: string): string {
    return key.slice(prefix.length).replace(/\/$/, "");
  }
}
