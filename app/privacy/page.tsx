import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="policy-page">
      <div className="policy-hero">
        <h1 className="policy-h1">Privacy Policy</h1>
        <p className="policy-meta">Last updated: December 2025 · <Link href="/" className="policy-link">Back to home</Link></p>
      </div>

      <div className="policy-content">
        <div className="policy-summary-box">
          <div className="policy-summary-icon">🔒</div>
          <div>
            <strong>Short version:</strong> BucketFox does not collect, transmit, or store any of your cloud storage credentials or file data. For S3, Azure, and GCP, everything happens between your browser and your storage provider. We never see your files.
          </div>
        </div>

        <h2 className="policy-h2">What we collect</h2>
        <p className="policy-p">BucketFox collects <strong>no personal information</strong> and requires no account or sign-up.</p>
        <p className="policy-p">The only data stored is in your own browser:</p>
        <ul className="policy-list">
          <li><strong>Connection profiles</strong> — if you save a profile, it is stored in your browser's <code>localStorage</code>. It stays on your device and is never sent to our servers.</li>
          <li><strong>Session credentials</strong> — credentials you enter are held in memory for the duration of your session. They are not persisted unless you explicitly save a profile.</li>
        </ul>

        <h2 className="policy-h2">How credentials are used</h2>
        <h3 className="policy-h3">AWS S3, Azure Blob, and Google Cloud Storage</h3>
        <p className="policy-p">For these three providers, BucketFox operates entirely within your browser. Your credentials are used by the respective cloud SDK (AWS SDK, Azure SDK) or the S3-compatible XML API running in your browser tab. API calls go <strong>directly from your browser to your storage provider's API endpoints</strong>. Our servers are never in the data path.</p>

        <h3 className="policy-h3">SFTP</h3>
        <p className="policy-p">SFTP connections are inherently server-side — SSH cannot run in a browser. When you connect via SFTP:</p>
        <ul className="policy-list">
          <li>Your SFTP credentials (host, port, username, password) are sent over <strong>HTTPS</strong> to our Next.js API route.</li>
          <li>Our server opens an SSH connection to your SFTP server, performs the requested operation (list, upload, download, etc.), and returns the result.</li>
          <li>Files are proxied through our server for the duration of the request and are <strong>not stored or logged</strong>.</li>
          <li>Credentials are <strong>not stored</strong> on our server — they are used for the single request and discarded.</li>
          <li>SFTP API routes are rate-limited to 30 requests per IP per minute.</li>
        </ul>

        <h2 className="policy-h2">Server logs</h2>
        <p className="policy-p">Like all web servers, our hosting provider may keep standard access logs (IP addresses, request paths, response codes, timestamps). These logs do not contain your storage credentials, file contents, or file names. Logs are retained for the minimum period required by our hosting provider and are not sold or shared.</p>

        <h2 className="policy-h2">Third-party services</h2>
        <p className="policy-p">BucketFox does not use advertising networks, analytics SDKs, tracking pixels, or social login buttons. No third-party JavaScript is loaded at runtime beyond the application itself.</p>

        <h2 className="policy-h2">Security</h2>
        <p className="policy-p">All pages are served over HTTPS with the following security headers:</p>
        <ul className="policy-list">
          <li>HTTP Strict Transport Security (HSTS) — 2-year max-age with preload</li>
          <li>Content Security Policy (CSP) — restricts script sources</li>
          <li>X-Frame-Options: DENY — prevents clickjacking</li>
          <li>X-Content-Type-Options: nosniff</li>
          <li>Referrer-Policy: strict-origin-when-cross-origin</li>
          <li>Permissions-Policy — disables camera, microphone, geolocation</li>
        </ul>

        <h2 className="policy-h2">Your rights</h2>
        <p className="policy-p">Because we collect no personal data, there is nothing to access, correct, or delete on our end. To remove saved connection profiles, use the profile management section in the BucketFox app, or clear your browser's localStorage for this site.</p>

        <h2 className="policy-h2">Changes to this policy</h2>
        <p className="policy-p">If we make material changes to this policy, we will update the date at the top of this page. We encourage you to review this page periodically.</p>

        <h2 className="policy-h2">Contact</h2>
        <p className="policy-p">If you have questions about this policy, open an issue on our GitHub repository.</p>

        <div className="policy-footer-nav">
          <Link href="/" className="btn-secondary">← Back to home</Link>
          <Link href="/app" className="btn-primary">Launch App →</Link>
        </div>
      </div>
    </div>
  );
}
