import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BucketFox",
    short_name: "BucketFox",
    description: "Browse and manage AWS S3, Azure Blob, GCP, SFTP, WebDAV and FTP files in one browser tab.",
    start_url: "/app",
    display: "standalone",
    background_color: "#0d1117",
    theme_color: "#0f766e",
    orientation: "any",
    categories: ["utilities", "productivity"],
    icons: [
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
