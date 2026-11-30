import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions about BucketFox: security, providers, CORS setup, file limits, self-hosting, and more.",
  openGraph: {
    title: "FAQ",
    description: "Frequently asked questions about BucketFox multi-cloud storage browser.",
  },
};

const FAQS = [
  {
    section: "General",
    items: [
      {
        q: "Is BucketFox free?",
        a: "Yes, completely free. No paid plans, no usage limits, no credit card. The source code is open source on GitHub.",
      },
      {
        q: "Do I need to create an account?",
        a: "No account needed. BucketFox runs entirely in your browser. Enter credentials, browse files, close the tab — nothing is stored on our servers.",
      },
      {
        q: "What browsers are supported?",
        a: "Any modern browser — Chrome, Firefox, Edge, Safari, and Brave. No plugins required.",
      },
      {
        q: "Is there a desktop app?",
        a: "Yes. Download for Linux (AppImage or .deb), macOS (DMG), or Windows (installer) from the GitHub releases page. Runs fully offline after install.",
      },
      {
        q: "Can I self-host BucketFox?",
        a: "Absolutely. Clone the repo and run npm install && npm run build && npm start. It's a standard Next.js app — deploy on Vercel, Railway, Render, or any Node.js host.",
      },
    ],
  },
  {
    section: "Security & Privacy",
    items: [
      {
        q: "Are my credentials safe?",
        a: "For AWS S3, Azure Blob, and GCP, credentials are held only in your browser's memory. They are never sent to BucketFox servers — your browser talks directly to your storage provider. For SFTP, WebDAV, and FTP, credentials are forwarded over HTTPS to our server proxy only for the duration of the request and are never logged or stored.",
      },
      {
        q: "What is the difference between browser-only and server-side providers?",
        a: "Browser-only (S3, Azure, GCP) support CORS, so your browser calls their APIs directly — BucketFox is never in the data path. Server-side (SFTP, WebDAV, FTP) don't expose browser-accessible APIs, so we relay through a secure server-side proxy.",
      },
      {
        q: "Does BucketFox collect analytics or telemetry?",
        a: "No. No analytics scripts, no tracking pixels, no cookies, no telemetry. The only network requests BucketFox makes go to your storage provider's API.",
      },
    ],
  },
  {
    section: "Connecting Providers",
    items: [
      {
        q: "Does BucketFox work with Cloudflare R2, MinIO, Backblaze B2, or Wasabi?",
        a: "Yes. Any S3-compatible storage with a custom endpoint works. In the S3 connection form, set the endpoint URL to your provider's S3-compatible URL and enter your access key and secret.",
      },
      {
        q: "How do I connect to Azure Blob Storage?",
        a: "Generate a SAS (Shared Access Signature) URL for your container in the Azure portal and paste it into BucketFox. Scope the SAS to read + write + delete on the specific container.",
      },
      {
        q: "How do I connect to Google Cloud Storage?",
        a: "Enable interoperability in your GCS bucket settings and create an HMAC key pair. BucketFox uses the S3-compatible XML API — no service account JSON needed.",
      },
      {
        q: "I'm getting a CORS error with S3. How do I fix it?",
        a: "Add a CORS policy to your S3 bucket allowing requests from the BucketFox origin. See the Docs page for the exact JSON policy to paste into your bucket's CORS settings in the AWS console.",
      },
    ],
  },
  {
    section: "Files & Uploads",
    items: [
      {
        q: "Is there a file size limit for uploads?",
        a: "No hard limit from BucketFox. For S3, Azure, and GCP, files upload via multipart directly from your browser. Practical limits depend on your storage provider. For SFTP/WebDAV/FTP, limits depend on your server.",
      },
      {
        q: "Can I share files with others?",
        a: "For AWS S3, generate presigned URLs with configurable expiry (1 hour to 7 days). Azure and GCP sharing is on the roadmap. SFTP, WebDAV, and FTP don't support presigned links by design.",
      },
      {
        q: "Can I save my connection details?",
        a: "Yes. After connecting, choose 'Remember' to save a profile to your browser's localStorage. Up to 8 profiles. Stored only in your browser — not synced to any server.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="faq-page">
      <div className="faq-hero">
        <div className="lp-label">FAQ</div>
        <h1 className="faq-h1">Frequently Asked Questions</h1>
        <p className="faq-sub">
          Everything you need to know about BucketFox.{" "}
          <a href="https://github.com/bucketfox/bucketfox/issues" target="_blank" rel="noopener noreferrer">
            Open an issue on GitHub →
          </a>
        </p>
      </div>

      <div className="faq-body">
        {FAQS.map((section) => (
          <div key={section.section} className="faq-section">
            <h2 className="faq-section-title">{section.section}</h2>
            <div className="faq-list">
              {section.items.map((item, i) => (
                <div key={i} className="faq-item">
                  <h3 className="faq-q">{item.q}</h3>
                  <p className="faq-a">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
