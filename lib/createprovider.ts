import type { Connection } from "./connection";
import type { StorageProvider } from "./providers";
import { S3Provider } from "./s3provider";
import { AzureProvider } from "./azureprovider";
import { GcpProvider } from "./gcpprovider";
import { SftpProvider } from "./sftpprovider";
import { WebDavProvider } from "./webdavprovider";
import { FtpProvider } from "./ftpprovider";

export function createProvider(conn: Connection): StorageProvider {
  switch (conn.provider) {
    case "s3":     return new S3Provider(conn);
    case "azure":  return new AzureProvider(conn);
    case "gcp":    return new GcpProvider(conn);
    case "sftp":   return new SftpProvider(conn);
    case "webdav": return new WebDavProvider(conn);
    case "ftp":    return new FtpProvider(conn);
  }
}
