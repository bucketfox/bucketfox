import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="landing">

      {/* Hero */}
      <section className="hero">
        <div className="wrap hero-inner">
          <div className="hero-eyebrow">
            <span className="hero-pill">✓ Free &amp; open source</span>
            <span className="hero-pill">✓ No account needed</span>
            <span className="hero-pill">✓ Cloud keys stay in your browser</span>
          </div>
          <h1 className="hero-h1">
            One browser.<br />
            <span className="hero-gradient">Every cloud.</span>
          </h1>
          <p className="hero-sub">
            Stop juggling cloud consoles. Manage files across{" "}
            <strong>AWS S3, Azure Blob, GCP, SFTP, WebDAV and FTP</strong>{" "}
            from a single tab — free, no account, and your S3, Azure and GCP credentials
            never touch our servers.
          </p>
          <div className="hero-cta">
            <Link href="/app" className="btn-hero-primary">Start Browsing Free →</Link>
            <Link href="/docs" className="btn-hero-sec">See how it works</Link>
          </div>
          <div className="hero-providers">
            <span className="hero-prov-item" style={{ color: "#FF9900" }}>☁ AWS S3</span>
            <span className="hero-sep">·</span>
            <span className="hero-prov-item" style={{ color: "#0078D4" }}>⬡ Azure</span>
            <span className="hero-sep">·</span>
            <span className="hero-prov-item" style={{ color: "#34A853" }}>◉ GCP</span>
            <span className="hero-sep">·</span>
            <span className="hero-prov-item" style={{ color: "#6B4FA0" }}>⇄ SFTP</span>
            <span className="hero-sep">·</span>
            <span className="hero-prov-item" style={{ color: "#0082C9" }}>🌐 WebDAV</span>
            <span className="hero-sep">·</span>
            <span className="hero-prov-item" style={{ color: "#E65100" }}>📡 FTP</span>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="stats-strip">
        <div className="wrap stats-inner">
          <div className="stat-item"><span className="stat-num">6</span><span className="stat-label">Storage providers</span></div>
          <div className="stat-div" />
          <div className="stat-item"><span className="stat-num">0</span><span className="stat-label">Backend servers for cloud</span></div>
          <div className="stat-div" />
          <div className="stat-item"><span className="stat-num">100%</span><span className="stat-label">Open source</span></div>
          <div className="stat-div" />
          <div className="stat-item"><span className="stat-num">Free</span><span className="stat-label">Forever</span></div>
        </div>
      </section>

      {/* Providers */}
      <section className="lp-section">
        <div className="wrap">
          <div className="lp-label">Supported providers</div>
          <h2 className="lp-h2">Every major storage, one tab</h2>
          <p className="lp-sub">Switch between providers without leaving the app. Save up to 8 connection profiles for quick access.</p>
          <div className="prov-grid">
            <div className="prov-card" style={{ "--prov-color": "#FF9900" } as React.CSSProperties}>
              <div className="prov-head">
                <div className="prov-icon" style={{ background: "rgba(255,153,0,.12)", color: "#FF9900" }}>☁</div>
                <div><div className="prov-name">AWS S3</div><div className="prov-badge browser">Browser-only · Zero proxy</div></div>
              </div>
              <p className="prov-desc">Full S3 API — buckets, folders, multipart uploads, presigned links. Also works with Cloudflare R2, MinIO, Backblaze B2, Wasabi.</p>
            </div>
            <div className="prov-card" style={{ "--prov-color": "#0078D4" } as React.CSSProperties}>
              <div className="prov-head">
                <div className="prov-icon" style={{ background: "rgba(0,120,212,.12)", color: "#0078D4" }}>⬡</div>
                <div><div className="prov-name">Azure Blob</div><div className="prov-badge browser">Browser-only · SAS token</div></div>
              </div>
              <p className="prov-desc">Azure Blob Storage containers via SAS URL — no server proxy, no SDK overhead. Direct browser-to-Azure data flow.</p>
            </div>
            <div className="prov-card" style={{ "--prov-color": "#34A853" } as React.CSSProperties}>
              <div className="prov-head">
                <div className="prov-icon" style={{ background: "rgba(52,168,83,.12)", color: "#34A853" }}>◉</div>
                <div><div className="prov-name">Google Cloud</div><div className="prov-badge browser">Browser-only · HMAC keys</div></div>
              </div>
              <p className="prov-desc">GCS buckets via HMAC keys and the S3-compatible XML API. No extra service account setup or OAuth dance needed.</p>
            </div>
            <div className="prov-card" style={{ "--prov-color": "#6B4FA0" } as React.CSSProperties}>
              <div className="prov-head">
                <div className="prov-icon" style={{ background: "rgba(107,79,160,.12)", color: "#6B4FA0" }}>⇄</div>
                <div><div className="prov-name">SFTP</div><div className="prov-badge server">Secure tunnel</div></div>
              </div>
              <p className="prov-desc">Any SSH/SFTP server — browse, upload, download, rename, delete via an encrypted server-side tunnel with rate limiting.</p>
            </div>
            <div className="prov-card" style={{ "--prov-color": "#0082C9" } as React.CSSProperties}>
              <div className="prov-head">
                <div className="prov-icon" style={{ background: "rgba(0,130,201,.12)", color: "#0082C9" }}>🌐</div>
                <div><div className="prov-name">WebDAV</div><div className="prov-badge server">Secure tunnel</div></div>
              </div>
              <p className="prov-desc">Nextcloud, ownCloud, Synology NAS, QNAP — full file management over WebDAV. Works with any standard WebDAV endpoint.</p>
            </div>
            <div className="prov-card" style={{ "--prov-color": "#E65100" } as React.CSSProperties}>
              <div className="prov-head">
                <div className="prov-icon" style={{ background: "rgba(230,81,0,.12)", color: "#E65100" }}>📡</div>
                <div><div className="prov-name">FTP / FTPS</div><div className="prov-badge server">Secure tunnel</div></div>
              </div>
              <p className="prov-desc">Legacy FTP and secure FTPS — shared hosting, cPanel, Plesk, vsftpd. Plain FTP or TLS-encrypted FTPS both supported.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="lp-section lp-alt">
        <div className="wrap">
          <div className="lp-label">Features</div>
          <h2 className="lp-h2">Everything you need, nothing you don&apos;t</h2>
          <div className="feat-grid">
            <div className="feat-card"><div className="feat-icon">🔒</div><h3 className="feat-title">Keys stay in your browser</h3><p className="feat-desc">For S3, Azure, and GCP your credentials are held in-memory only. Files go directly from your browser to your cloud — BucketFox is never in the data path.</p></div>
            <div className="feat-card"><div className="feat-icon">⚡</div><h3 className="feat-title">Multipart & parallel uploads</h3><p className="feat-desc">Large files split and upload in parallel with real-time progress bars. Drag-and-drop folders or multi-select files for batch operations.</p></div>
            <div className="feat-card"><div className="feat-icon">🔗</div><h3 className="feat-title">Presigned share links</h3><p className="feat-desc">Generate time-limited download URLs for any file without making buckets public. Set expiry from 1 hour to 7 days.</p></div>
            <div className="feat-card"><div className="feat-icon">👁️</div><h3 className="feat-title">In-browser file preview</h3><p className="feat-desc">Preview images, PDFs, text, and code files instantly without downloading. Secure stream direct to your browser.</p></div>
            <div className="feat-card"><div className="feat-icon">💾</div><h3 className="feat-title">Saved connection profiles</h3><p className="feat-desc">Save up to 8 connection profiles for quick switching. Stored in your browser's localStorage — nothing on our servers.</p></div>
            <div className="feat-card"><div className="feat-icon">⏱️</div><h3 className="feat-title">Auto session timeout</h3><p className="feat-desc">Credentials auto-clear after inactivity (15 min – 4 hours). One-minute warning before the session ends.</p></div>
            <div className="feat-card"><div className="feat-icon">🖥️</div><h3 className="feat-title">Desktop app</h3><p className="feat-desc">Download for Linux (AppImage, .deb), macOS (DMG), or Windows (installer). Same features, works offline.</p></div>
            <div className="feat-card"><div className="feat-icon">🌙</div><h3 className="feat-title">Dark mode</h3><p className="feat-desc">Automatic light/dark mode follows your OS preference. Easy on the eyes during long file management sessions.</p></div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="lp-section">
        <div className="wrap">
          <div className="lp-label">How it works</div>
          <h2 className="lp-h2">Up and running in 30 seconds</h2>
          <div className="steps-wrap">
            <div className="step">
              <div className="step-num">1</div>
              <div className="step-body">
                <h3 className="step-title">Pick your provider</h3>
                <p className="step-desc">Choose from AWS S3, Azure Blob, GCP, SFTP, WebDAV, or FTP. Load a saved profile or fill in credentials fresh.</p>
              </div>
            </div>
            <div className="step-line" />
            <div className="step">
              <div className="step-num">2</div>
              <div className="step-body">
                <h3 className="step-title">Enter credentials</h3>
                <p className="step-desc">Paste your access key, SAS URL, HMAC pair, or server details. S3, Azure and GCP keys stay in your browser and are never sent to us. SFTP, WebDAV and FTP logins pass through our proxy for each request and are never stored.</p>
              </div>
            </div>
            <div className="step-line" />
            <div className="step">
              <div className="step-num">3</div>
              <div className="step-body">
                <h3 className="step-title">Browse and manage</h3>
                <p className="step-desc">Upload, download, rename, delete, preview, and share files — just like a desktop file manager, in your browser.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="lp-section lp-alt">
        <div className="wrap">
          <div className="sec-block">
            <div className="sec-left">
              <div className="lp-label">Security</div>
              <h2 className="sec-title">Built with privacy first</h2>
              <p className="sec-text">
                For AWS S3, Azure Blob, and Google Cloud your browser talks
                <strong> directly</strong> to your storage provider — BucketFox
                is never in the data path. SFTP, WebDAV, and FTP use an
                encrypted server-side tunnel with rate limiting and zero credential logging.
              </p>
              <Link href="/privacy" className="sec-link">Read the full privacy policy →</Link>
            </div>
            <div className="sec-checks">
              <div className="sec-check"><span className="sec-check-icon">✓</span> Credentials stored in-memory only</div>
              <div className="sec-check"><span className="sec-check-icon">✓</span> S3 / Azure / GCP: zero server proxy</div>
              <div className="sec-check"><span className="sec-check-icon">✓</span> SFTP tunnel: rate-limited, no logging</div>
              <div className="sec-check"><span className="sec-check-icon">✓</span> HSTS, CSP, X-Frame-Options headers</div>
              <div className="sec-check"><span className="sec-check-icon">✓</span> Open source — audit the code yourself</div>
              <div className="sec-check"><span className="sec-check-icon">✓</span> No analytics, no tracking, no cookies</div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-section">
        <div className="wrap">
          <div className="lp-label">FAQ</div>
          <h2 className="lp-h2">Common questions</h2>
          <div className="home-faq-grid">
            {[
              { q: "Is BucketFox free?", a: "Yes — completely free, open source, no account required." },
              { q: "Do my credentials go to your servers?", a: "For S3, Azure, and GCP: never. Your browser talks directly to your storage. For SFTP/WebDAV/FTP we use a secure tunnel — credentials are never logged or stored." },
              { q: "Does it work with Cloudflare R2 or MinIO?", a: "Yes. Any S3-compatible storage with a custom endpoint works — R2, MinIO, Backblaze B2, Wasabi, and more." },
              { q: "Can I save connection profiles?", a: "Yes, up to 8 profiles saved in your browser's localStorage — nothing on our servers." },
              { q: "Is there a desktop app?", a: "Yes. Download for Linux (AppImage / .deb), macOS (DMG), and Windows (installer) from GitHub releases." },
              { q: "Can I self-host BucketFox?", a: "Yes — it's a standard Next.js app. Deploy on Vercel, Railway, Render, or any Node.js host in minutes." },
            ].map(({ q, a }) => (
              <div key={q} className="home-faq-item">
                <h3 className="home-faq-q">{q}</h3>
                <p className="home-faq-a">{a}</p>
              </div>
            ))}
          </div>
          <div className="home-faq-more">
            <Link href="/faq" className="btn-hero-sec">View all FAQ →</Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta-wrap">
        <div className="wrap lp-cta-box">
          <h2 className="lp-cta-h2">Ready to manage your cloud storage?</h2>
          <p className="lp-cta-sub">Free · Open source · No account required · Works in any browser</p>
          <div className="lp-cta-row">
            <Link href="/app" className="btn-hero-primary btn-cta-lg">Launch BucketFox →</Link>
            <Link href="/docs" className="btn-hero-sec">Read the Docs</Link>
          </div>
        </div>
      </section>

    </div>
  );
}
