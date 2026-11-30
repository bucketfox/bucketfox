import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Storage Browser",
  description: "Browse and manage your cloud storage — AWS S3, Azure Blob, GCP, SFTP, WebDAV and FTP in one tab.",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return children;
}
