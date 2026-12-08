import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

const SITE_URL = "https://bucketfox.dev";
const TITLE = "BucketFox — Free Cloud Storage Browser for S3, Azure, GCP & SFTP";
const DESC =
  "Browse, upload, and manage files across AWS S3, Azure Blob, Google Cloud, SFTP, WebDAV and FTP — free, no sign-up, and S3, Azure and GCP credentials never leave your browser.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s - BucketFox",
  },
  description: DESC,
  applicationName: "BucketFox",
  keywords: [
    "S3 browser", "AWS S3 file manager", "Azure Blob browser",
    "GCP storage browser", "SFTP client web", "WebDAV browser",
    "FTP client browser", "cloud storage manager", "open source S3 GUI",
    "Cloudflare R2 browser", "MinIO GUI", "Backblaze B2 browser",
    "multi-cloud storage", "free S3 browser",
  ],
  authors: [{ name: "BucketFox", url: SITE_URL }],
  creator: "BucketFox",
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "BucketFox",
    title: TITLE,
    description: DESC,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "BucketFox — One browser. Every cloud." }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESC,
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: "/favicon.svg",
  },
  manifest: "/manifest.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
  },
  alternates: { canonical: SITE_URL },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1117" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('bf-theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}` }} />
      </head>
      <body>
        <header className="top">
          <div className="wrap top-inner">
            <Link href="/" className="logo" aria-label="BucketFox home">
              <span aria-hidden="true">🦊</span>
              <span>BucketFox</span>
            </Link>
            <nav className="top-nav">
              <Link href="/" className="nav-link">Home</Link>
              <Link href="/docs" className="nav-link">Docs</Link>
              <Link href="/faq" className="nav-link">FAQ</Link>
              <Link href="/privacy" className="nav-link">Privacy</Link>
              <ThemeToggle />
              <Link href="/app" className="nav-launch">Launch App →</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <div className="wrap foot-inner">
            <div className="foot-links">
              <Link href="/" className="foot-link">Home</Link>
              <Link href="/app" className="foot-link">App</Link>
              <Link href="/docs" className="foot-link">Docs</Link>
              <Link href="/faq" className="foot-link">FAQ</Link>
              <Link href="/privacy" className="foot-link">Privacy</Link>
            </div>
            <span className="foot-tagline">🔒 S3, Azure &amp; GCP keys stay in your browser — files go directly to your storage.</span>
            <span className="foot-providers">AWS S3 · Azure Blob · GCP · SFTP · WebDAV · FTP</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
