export type FolderEntry = { kind: "folder"; key: string; name: string };
export type FileEntry = {
  kind: "file";
  key: string;
  name: string;
  size: number;
  modified?: Date;
  storageClass?: string;
};
export type Entry = FolderEntry | FileEntry;
export type Page = { entries: Entry[]; nextToken?: string };

export interface UploadHandle {
  done(): Promise<void>;
  abort(): void;
}

export interface ErrorInfo {
  message: string;
  maybeCors: boolean;
}

export interface StorageProvider {
  readonly containerName: string;
  readonly providerType: "s3" | "azure" | "gcp" | "sftp" | "webdav" | "ftp";
  readonly endpointLabel: string;

  testConnection(): Promise<void>;
  listPage(prefix: string, token?: string): Promise<Page>;
  /** Returns a URL usable in <img>, <video>, <iframe>, <a href> etc. May be a blob URL. */
  getObjectUrl(key: string, forceDownload?: boolean): Promise<string>;
  readText(key: string, maxBytes?: number): Promise<{ text: string; truncated: boolean }>;
  upload(key: string, file: File, onProgress: (loaded: number) => void): UploadHandle;
  createFolder(key: string): Promise<void>;
  listAllKeys(prefix: string): Promise<string[]>;
  deleteKeys(keys: string[]): Promise<void>;
  rename(from: string, to: string): Promise<void>;
  /** Returns a shareable URL with the given TTL in seconds. */
  shareUrl(key: string, expiresIn: number): Promise<string>;
  supportsShare(): boolean;
  describeError(err: unknown): ErrorInfo;
}
