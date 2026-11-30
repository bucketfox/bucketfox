import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Docs",
  description: "Setup guides for AWS S3, Azure Blob, GCP Storage, SFTP, WebDAV and FTP with BucketFox. CORS config, IAM steps, HMAC keys, and more.",
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
