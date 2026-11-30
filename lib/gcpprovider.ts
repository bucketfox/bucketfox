// GCP Cloud Storage supports an S3-compatible XML API using HMAC keys.
// We reuse the S3Provider with the GCS endpoint so no extra package is needed.
import type { GcpConnection } from "./connection";
import type { ErrorInfo, Page, StorageProvider, UploadHandle } from "./providers";
import { S3Provider } from "./s3provider";

export class GcpProvider implements StorageProvider {
  readonly providerType = "gcp" as const;
  readonly containerName: string;
  readonly endpointLabel = "storage.googleapis.com";
  private inner: S3Provider;

  constructor(conn: GcpConnection) {
    this.containerName = conn.bucket;
    this.inner = new S3Provider({
      provider: "s3",
      accessKeyId: conn.hmacKey,
      secretAccessKey: conn.hmacSecret,
      region: "auto",
      bucket: conn.bucket,
      endpoint: "https://storage.googleapis.com",
      remember: conn.remember,
      label: conn.label,
      sessionTimeout: conn.sessionTimeout,
    });
  }

  testConnection = () => this.inner.testConnection();
  listPage = (prefix: string, token?: string) => this.inner.listPage(prefix, token);
  getObjectUrl = (key: string, forceDownload?: boolean) => this.inner.getObjectUrl(key, forceDownload);
  readText = (key: string, maxBytes?: number) => this.inner.readText(key, maxBytes);
  upload = (key: string, file: File, onProgress: (n: number) => void) => this.inner.upload(key, file, onProgress);
  createFolder = (key: string) => this.inner.createFolder(key);
  listAllKeys = (prefix: string) => this.inner.listAllKeys(prefix);
  deleteKeys = (keys: string[]) => this.inner.deleteKeys(keys);
  rename = (from: string, to: string) => this.inner.rename(from, to);
  shareUrl = (key: string, expiresIn: number) => this.inner.shareUrl(key, expiresIn);
  supportsShare = () => this.inner.supportsShare();

  describeError(err: unknown): ErrorInfo {
    const info = this.inner.describeError(err);
    if (info.maybeCors) {
      info.message = "Network error. Configure CORS on your GCS bucket and ensure you're using HMAC keys.";
    }
    return info;
  }
}
