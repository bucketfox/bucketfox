import {
  CopyObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { S3Connection } from "./connection";
import type { Entry, ErrorInfo, FileEntry, FolderEntry, Page, StorageProvider, UploadHandle } from "./providers";

export class S3Provider implements StorageProvider {
  readonly providerType = "s3" as const;
  readonly containerName: string;
  readonly endpointLabel: string;
  protected client: S3Client;

  constructor(conn: S3Connection) {
    this.containerName = conn.bucket;
    this.endpointLabel = conn.endpoint ? new URL(conn.endpoint).hostname : conn.region;
    this.client = new S3Client({
      region: conn.region,
      endpoint: conn.endpoint || undefined,
      forcePathStyle: Boolean(conn.endpoint),
      credentials: {
        accessKeyId: conn.accessKeyId,
        secretAccessKey: conn.secretAccessKey,
        sessionToken: conn.sessionToken || undefined,
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }

  async testConnection(): Promise<void> {
    await this.client.send(new ListObjectsV2Command({ Bucket: this.containerName, MaxKeys: 1 }));
  }

  async listPage(prefix: string, token?: string): Promise<Page> {
    const res = await this.client.send(new ListObjectsV2Command({
      Bucket: this.containerName,
      Prefix: prefix || undefined,
      Delimiter: "/",
      ContinuationToken: token,
      MaxKeys: 1000,
    }));
    const folders: FolderEntry[] = (res.CommonPrefixes ?? [])
      .map((p) => p.Prefix)
      .filter((p): p is string => Boolean(p))
      .map((p) => ({ kind: "folder" as const, key: p, name: this.baseName(p, prefix) }));
    const files: FileEntry[] = (res.Contents ?? [])
      .filter((o) => o.Key && o.Key !== prefix)
      .map((o) => ({
        kind: "file" as const,
        key: o.Key!,
        name: this.baseName(o.Key!, prefix),
        size: o.Size ?? 0,
        modified: o.LastModified,
        storageClass: o.StorageClass,
      }));
    return { entries: [...folders, ...files], nextToken: res.IsTruncated ? res.NextContinuationToken : undefined };
  }

  async getObjectUrl(key: string, forceDownload?: boolean): Promise<string> {
    const name = key.split("/").pop() || "file";
    const cmd = new GetObjectCommand({
      Bucket: this.containerName,
      Key: key,
      ResponseContentDisposition: forceDownload
        ? `attachment; filename*=UTF-8''${encodeURIComponent(name)}`
        : undefined,
    });
    return getSignedUrl(this.client, cmd, { expiresIn: 900 });
  }

  async readText(key: string, maxBytes = 512 * 1024): Promise<{ text: string; truncated: boolean }> {
    const res = await this.client.send(new GetObjectCommand({
      Bucket: this.containerName,
      Key: key,
      Range: `bytes=0-${maxBytes - 1}`,
    }));
    const text = (await res.Body?.transformToString()) ?? "";
    const total = Number(res.ContentRange?.split("/")[1] ?? text.length);
    return { text, truncated: total > maxBytes };
  }

  upload(key: string, file: File, onProgress: (loaded: number) => void): UploadHandle {
    const up = new Upload({
      client: this.client,
      params: { Bucket: this.containerName, Key: key, Body: file, ContentType: file.type || undefined },
      queueSize: 4,
      partSize: 8 * 1024 * 1024,
      leavePartsOnError: false,
    });
    up.on("httpUploadProgress", (p) => onProgress(p.loaded ?? 0));
    return { done: () => up.done().then(() => {}), abort: () => { void up.abort(); } };
  }

  async createFolder(key: string): Promise<void> {
    await this.client.send(new PutObjectCommand({ Bucket: this.containerName, Key: key, Body: "" }));
  }

  async listAllKeys(prefix: string): Promise<string[]> {
    const keys: string[] = [];
    let token: string | undefined;
    do {
      const res = await this.client.send(new ListObjectsV2Command({
        Bucket: this.containerName,
        Prefix: prefix,
        ContinuationToken: token,
      }));
      for (const o of res.Contents ?? []) if (o.Key) keys.push(o.Key);
      token = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (token);
    return keys;
  }

  async deleteKeys(keys: string[]): Promise<void> {
    for (let i = 0; i < keys.length; i += 1000) {
      const batch = keys.slice(i, i + 1000);
      const res = await this.client.send(new DeleteObjectsCommand({
        Bucket: this.containerName,
        Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
      }));
      const first = res.Errors?.[0];
      if (first) throw new Error(`Could not delete ${first.Key}: ${first.Message ?? first.Code}`);
    }
  }

  async rename(from: string, to: string): Promise<void> {
    const source = `${this.containerName}/${from}`.split("/").map(encodeURIComponent).join("/");
    await this.client.send(new CopyObjectCommand({ Bucket: this.containerName, Key: to, CopySource: source }));
    await this.deleteKeys([from]);
  }

  async shareUrl(key: string, expiresIn: number): Promise<string> {
    const cmd = new GetObjectCommand({ Bucket: this.containerName, Key: key });
    return getSignedUrl(this.client, cmd, { expiresIn });
  }

  supportsShare(): boolean { return true; }

  describeError(err: unknown): ErrorInfo {
    const e = err as { name?: string; message?: string; $metadata?: { httpStatusCode?: number } };
    const name = e?.name ?? "";
    const message = e?.message ?? String(err);
    if (name === "TypeError" || /failed to fetch|networkerror|load failed/i.test(message)) {
      return { message: "Browser could not reach the bucket. Check CORS configuration.", maybeCors: true };
    }
    if (name === "NoSuchBucket") return { message: "Bucket does not exist in this region.", maybeCors: false };
    if (name === "InvalidAccessKeyId") return { message: "Access key ID is not valid.", maybeCors: false };
    if (name === "SignatureDoesNotMatch") return { message: "Secret access key is wrong.", maybeCors: false };
    if (name === "AccessDenied" || e?.$metadata?.httpStatusCode === 403)
      return { message: "Access denied. Check IAM permissions for this bucket.", maybeCors: false };
    if (name === "PermanentRedirect" || name === "AuthorizationHeaderMalformed")
      return { message: "Wrong region. Check the bucket's region in AWS console.", maybeCors: false };
    return { message: message || name || "Something went wrong.", maybeCors: false };
  }

  protected baseName(key: string, prefix: string): string {
    return key.slice(prefix.length).replace(/\/$/, "");
  }
}
