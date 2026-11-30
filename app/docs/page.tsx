"use client";

import { useState } from "react";
import Link from "next/link";

type Tab = "s3" | "azure" | "gcp" | "sftp" | "webdav" | "ftp";

const TABS: { id: Tab; label: string; color: string }[] = [
  { id: "s3",     label: "☁ AWS S3",      color: "#FF9900" },
  { id: "azure",  label: "⬡ Azure Blob",  color: "#0078D4" },
  { id: "gcp",    label: "◉ Google Cloud", color: "#34A853" },
  { id: "sftp",   label: "⇄ SFTP",         color: "#6B4FA0" },
  { id: "webdav", label: "🌐 WebDAV",       color: "#0082C9" },
  { id: "ftp",    label: "📡 FTP/FTPS",     color: "#E65100" },
];

export default function DocsPage() {
  const [tab, setTab] = useState<Tab>("s3");

  return (
    <div className="docs-page">
      <div className="docs-hero">
        <h1 className="docs-h1">Setup Guides</h1>
        <p className="docs-sub">Step-by-step instructions for connecting every supported provider.</p>
      </div>

      <div className="docs-tabs">
        {TABS.map(t => (
          <button
            key={t.id}
            className={`docs-tab ${tab === t.id ? "docs-tab-active" : ""}`}
            style={tab === t.id ? { borderBottomColor: t.color, color: t.color } : {}}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="docs-content">
        {tab === "s3" && <S3Guide />}
        {tab === "azure" && <AzureGuide />}
        {tab === "gcp" && <GcpGuide />}
        {tab === "sftp"   && <SftpGuide />}
        {tab === "webdav" && <WebDavGuide />}
        {tab === "ftp"    && <FtpGuide />}
      </div>
    </div>
  );
}

function S3Guide() {
  return (
    <div className="guide">
      <div className="guide-banner" style={{ background: "rgba(255,153,0,0.1)", borderColor: "#FF9900" }}>
        <span className="guide-banner-icon">🔒</span>
        <span>Browser-only — your keys go from your browser directly to AWS. BucketFox servers are never in the data path.</span>
      </div>

      <h2 className="guide-h2">Prerequisites</h2>
      <ul className="guide-list">
        <li>An AWS account with an S3 bucket</li>
        <li>An IAM user with <code>s3:*</code> permissions (or at minimum <code>s3:GetObject</code>, <code>s3:PutObject</code>, <code>s3:DeleteObject</code>, <code>s3:ListBucket</code>)</li>
        <li>An Access Key ID and Secret Access Key for that IAM user</li>
      </ul>

      <h2 className="guide-h2">Step 1 — Create an IAM user</h2>
      <ol className="guide-list guide-ol">
        <li>In the AWS Console, go to <strong>IAM → Users → Create user</strong>.</li>
        <li>Give it a name like <code>bucketfox-readonly</code> or <code>bucketfox-admin</code>.</li>
        <li>Attach the policy <strong>AmazonS3FullAccess</strong>, or create a custom inline policy with only the permissions you need.</li>
        <li>Go to <strong>Security credentials → Create access key</strong>. Choose "Application running outside AWS".</li>
        <li>Copy the <strong>Access Key ID</strong> and <strong>Secret Access Key</strong> — you will only see the secret once.</li>
      </ol>

      <h2 className="guide-h2">Step 2 — Configure CORS on your bucket</h2>
      <p className="guide-p">BucketFox runs in your browser, so your bucket must allow cross-origin requests.</p>
      <p className="guide-p">In the AWS Console, go to <strong>S3 → Your Bucket → Permissions → Cross-origin resource sharing (CORS)</strong> and paste:</p>
      <pre className="guide-code">{`[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": ["ETag", "Content-Length", "Content-Type"]
  }
]`}</pre>
      <p className="guide-note">For production, replace <code>"*"</code> in AllowedOrigins with your deployed domain.</p>

      <h2 className="guide-h2">Step 3 — Connect in BucketFox</h2>
      <ol className="guide-list guide-ol">
        <li>Open <Link href="/app" className="guide-link">BucketFox</Link> and select <strong>AWS S3</strong>.</li>
        <li>Paste your Access Key ID and Secret Access Key.</li>
        <li>Enter your bucket name and select the AWS region.</li>
        <li>Optionally enter a custom endpoint for S3-compatible services (Cloudflare R2, MinIO, etc.).</li>
        <li>Click <strong>Connect</strong>.</li>
      </ol>

      <h2 className="guide-h2">S3-compatible services</h2>
      <div className="guide-compat-grid">
        <div className="guide-compat-card">
          <strong>Cloudflare R2</strong>
          <p>Endpoint: <code>https://&lt;account-id&gt;.r2.cloudflarestorage.com</code><br />Region: <code>auto</code></p>
        </div>
        <div className="guide-compat-card">
          <strong>MinIO</strong>
          <p>Endpoint: <code>http://localhost:9000</code> (or your server URL)<br />Region: any value (e.g. <code>us-east-1</code>)</p>
        </div>
        <div className="guide-compat-card">
          <strong>Backblaze B2</strong>
          <p>Endpoint: <code>https://s3.us-west-004.backblazeb2.com</code> (varies by region)<br />Use B2 Application Key ID and Key.</p>
        </div>
        <div className="guide-compat-card">
          <strong>Wasabi</strong>
          <p>Endpoint: <code>https://s3.wasabisys.com</code><br />Region: match your bucket region.</p>
        </div>
      </div>
    </div>
  );
}

function AzureGuide() {
  return (
    <div className="guide">
      <div className="guide-banner" style={{ background: "rgba(0,120,212,0.1)", borderColor: "#0078D4" }}>
        <span className="guide-banner-icon">🔒</span>
        <span>Browser-only — your SAS token is used directly by your browser. BucketFox servers see no data.</span>
      </div>

      <h2 className="guide-h2">Prerequisites</h2>
      <ul className="guide-list">
        <li>An Azure subscription with a Storage Account</li>
        <li>A blob container inside that Storage Account</li>
        <li>A SAS (Shared Access Signature) token for the container</li>
      </ul>

      <h2 className="guide-h2">Step 1 — Generate a SAS token</h2>
      <ol className="guide-list guide-ol">
        <li>In the Azure Portal, navigate to your <strong>Storage Account → Containers</strong> and open your container.</li>
        <li>Click <strong>Shared access tokens</strong> in the left menu.</li>
        <li>Set <strong>Permissions</strong>: check Read, Add, Create, Write, Delete, List.</li>
        <li>Set an <strong>Expiry time</strong> (e.g. 24 hours or 7 days for personal use).</li>
        <li>Click <strong>Generate SAS token and URL</strong>.</li>
        <li>Copy the <strong>Blob SAS URL</strong> (the full URL including the <code>?sv=...&amp;sig=...</code> query string).</li>
      </ol>

      <p className="guide-note">The SAS URL grants access to the container for the duration you set. Treat it like a password — anyone with this URL can access your container within the expiry window.</p>

      <h2 className="guide-h2">Step 2 — Configure CORS on your Storage Account</h2>
      <p className="guide-p">In the Azure Portal, go to <strong>Storage Account → Resource sharing (CORS)</strong> under Settings.</p>
      <p className="guide-p">Under the <strong>Blob service</strong> tab, add a rule:</p>
      <div className="guide-table-wrap">
        <table className="guide-table">
          <thead><tr><th>Allowed origins</th><th>Allowed methods</th><th>Allowed headers</th><th>Exposed headers</th><th>Max age</th></tr></thead>
          <tbody><tr><td>*</td><td>GET, PUT, POST, DELETE, HEAD, OPTIONS</td><td>*</td><td>ETag, Content-Length, Content-Type, x-ms-*</td><td>86400</td></tr></tbody>
        </table>
      </div>

      <h2 className="guide-h2">Step 3 — Connect in BucketFox</h2>
      <ol className="guide-list guide-ol">
        <li>Open <Link href="/app" className="guide-link">BucketFox</Link> and select <strong>Azure Blob</strong>.</li>
        <li>Paste the full <strong>Blob SAS URL</strong> (it should include your storage account, container name, and the query string).</li>
        <li>Click <strong>Connect</strong>.</li>
      </ol>
    </div>
  );
}

function GcpGuide() {
  return (
    <div className="guide">
      <div className="guide-banner" style={{ background: "rgba(52,168,83,0.1)", borderColor: "#34A853" }}>
        <span className="guide-banner-icon">🔒</span>
        <span>Browser-only — GCS is accessed via the S3-compatible XML API with HMAC keys. No server proxy needed.</span>
      </div>

      <h2 className="guide-h2">Prerequisites</h2>
      <ul className="guide-list">
        <li>A Google Cloud project with Cloud Storage enabled</li>
        <li>A GCS bucket</li>
        <li>HMAC keys for a service account or your own user</li>
      </ul>

      <h2 className="guide-h2">Step 1 — Create HMAC keys</h2>
      <ol className="guide-list guide-ol">
        <li>In Google Cloud Console, navigate to <strong>Cloud Storage → Settings → Interoperability</strong>.</li>
        <li>Under <strong>Service account HMAC</strong>, click <strong>Create a key for a service account</strong>.</li>
        <li>Select or create a service account with <code>storage.objects.*</code> and <code>storage.buckets.list</code> permissions.</li>
        <li>Click <strong>Create key</strong> and copy the <strong>Access key</strong> and <strong>Secret</strong>.</li>
      </ol>

      <p className="guide-note">Alternatively, under <strong>Your interoperability access keys</strong>, click <strong>Create a key</strong> to generate keys tied to your own Google account. These expire if your account loses access to the project.</p>

      <h2 className="guide-h2">Step 2 — Configure CORS on your bucket</h2>
      <p className="guide-p">Create a file <code>cors.json</code>:</p>
      <pre className="guide-code">{`[
  {
    "origin": ["*"],
    "method": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "responseHeader": ["Content-Type", "ETag"],
    "maxAgeSeconds": 3600
  }
]`}</pre>
      <p className="guide-p">Apply it with the Google Cloud CLI:</p>
      <pre className="guide-code">gcloud storage buckets update gs://YOUR_BUCKET --cors-file=cors.json</pre>

      <h2 className="guide-h2">Step 3 — Connect in BucketFox</h2>
      <ol className="guide-list guide-ol">
        <li>Open <Link href="/app" className="guide-link">BucketFox</Link> and select <strong>Google Cloud Storage</strong>.</li>
        <li>Paste your HMAC <strong>Access Key ID</strong> and <strong>Secret</strong>.</li>
        <li>Enter your bucket name. Region is set to <code>auto</code> automatically.</li>
        <li>Click <strong>Connect</strong>.</li>
      </ol>
    </div>
  );
}

function SftpGuide() {
  return (
    <div className="guide">
      <div className="guide-banner" style={{ background: "rgba(107,79,160,0.1)", borderColor: "#6B4FA0" }}>
        <span className="guide-banner-icon">⚠️</span>
        <span><strong>Server-side connection</strong> — SFTP credentials are sent over HTTPS to our server, which opens an SSH tunnel to your server. Files are proxied through our server. Never use with untrusted deployments.</span>
      </div>

      <h2 className="guide-h2">Prerequisites</h2>
      <ul className="guide-list">
        <li>An SSH/SFTP server accessible from the internet (or your local network)</li>
        <li>A username and password, or SSH key pair</li>
        <li>Port 22 open (or your server's configured SSH port)</li>
      </ul>

      <h2 className="guide-h2">Connect in BucketFox</h2>
      <ol className="guide-list guide-ol">
        <li>Open <Link href="/app" className="guide-link">BucketFox</Link> and select <strong>SFTP</strong>.</li>
        <li>Enter your server <strong>hostname</strong> (IP or domain) and <strong>port</strong> (default 22).</li>
        <li>Enter your <strong>username</strong> and <strong>password</strong>.</li>
        <li>Optionally enter a <strong>Base path</strong> to start in a specific directory (e.g. <code>/home/user/files</code>).</li>
        <li>Click <strong>Connect</strong>.</li>
      </ol>

      <h2 className="guide-h2">Security best practices for SFTP</h2>
      <div className="guide-security-tips">
        <div className="guide-tip">
          <div className="guide-tip-icon">👤</div>
          <div>
            <strong>Use a dedicated SFTP user</strong>
            <p>Create a separate user account with minimal permissions rather than using root or your main account.</p>
          </div>
        </div>
        <div className="guide-tip">
          <div className="guide-tip-icon">📁</div>
          <div>
            <strong>ChrootDirectory restriction</strong>
            <p>In <code>/etc/ssh/sshd_config</code>, use <code>ChrootDirectory</code> to restrict the SFTP user to their home directory.</p>
            <pre className="guide-code guide-code-sm">{`Match User sftpuser
  ChrootDirectory /home/sftpuser
  ForceCommand internal-sftp
  AllowTcpForwarding no`}</pre>
          </div>
        </div>
        <div className="guide-tip">
          <div className="guide-tip-icon">🔑</div>
          <div>
            <strong>Prefer SSH key authentication</strong>
            <p>Disable password authentication in <code>sshd_config</code> and use an SSH key pair. Add your public key to <code>~/.ssh/authorized_keys</code> on the server.</p>
          </div>
        </div>
        <div className="guide-tip">
          <div className="guide-tip-icon">🛡️</div>
          <div>
            <strong>Rate limiting</strong>
            <p>BucketFox applies a server-side rate limit of 30 SFTP API requests per IP per minute to prevent abuse.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function WebDavGuide() {
  return (
    <div className="guide">
      <div className="guide-banner" style={{ background: "rgba(0,130,201,0.1)", borderColor: "#0082C9" }}>
        <span className="guide-banner-icon">⚠️</span>
        <span><strong>Server-side connection</strong> — WebDAV credentials are sent over HTTPS to our server, which connects to your WebDAV host. Files are proxied through our server. Self-host BucketFox for maximum privacy.</span>
      </div>

      <h2 className="guide-h2">What is WebDAV?</h2>
      <p className="guide-p">WebDAV (Web Distributed Authoring and Versioning) is a protocol for managing files over HTTP. It is built into Nextcloud, ownCloud, most NAS devices (Synology, QNAP, TrueNAS), macOS Server, and many other systems.</p>

      <h2 className="guide-h2">Nextcloud setup</h2>
      <ol className="guide-list guide-ol">
        <li>Your WebDAV URL is: <code>https://your-nextcloud.com/remote.php/dav/files/YOUR_USERNAME/</code></li>
        <li>Use your Nextcloud username and password (or an App Password — recommended).</li>
        <li>To create an App Password: go to <strong>Settings → Security → Devices &amp; Sessions → Create new app password</strong>.</li>
        <li>Open <Link href="/app" className="guide-link">BucketFox</Link>, select <strong>WebDAV</strong>, and paste the URL along with your credentials.</li>
      </ol>

      <h2 className="guide-h2">ownCloud setup</h2>
      <ol className="guide-list guide-ol">
        <li>Your WebDAV URL is: <code>https://your-owncloud.com/remote.php/webdav/</code></li>
        <li>Use your ownCloud username and password or an app-specific password.</li>
      </ol>

      <h2 className="guide-h2">Synology NAS setup</h2>
      <ol className="guide-list guide-ol">
        <li>Enable WebDAV in <strong>Control Panel → File Services → WebDAV</strong>.</li>
        <li>Your URL is: <code>https://your-nas:5006</code> (HTTPS port) or <code>http://your-nas:5005</code>.</li>
        <li>Use your Synology username and password.</li>
      </ol>

      <h2 className="guide-h2">Generic WebDAV server</h2>
      <p className="guide-p">Enter the full URL to the WebDAV root (must end with <code>/</code>), your username, and password. Use the Base path field to start browsing in a specific sub-directory.</p>
    </div>
  );
}

function FtpGuide() {
  return (
    <div className="guide">
      <div className="guide-banner" style={{ background: "rgba(230,81,0,0.1)", borderColor: "#E65100" }}>
        <span className="guide-banner-icon">⚠️</span>
        <span><strong>Server-side connection</strong> — FTP credentials are sent over HTTPS to our server. <strong>Always use FTPS</strong> (TLS encryption) when connecting to remote servers — plain FTP transmits credentials in plaintext.</span>
      </div>

      <h2 className="guide-h2">Prerequisites</h2>
      <ul className="guide-list">
        <li>An FTP or FTPS server accessible from the internet (or your local network)</li>
        <li>A username and password</li>
        <li>Port 21 open (FTP/FTPS) — or your server&apos;s configured port</li>
      </ul>

      <h2 className="guide-h2">Connect in BucketFox</h2>
      <ol className="guide-list guide-ol">
        <li>Open <Link href="/app" className="guide-link">BucketFox</Link> and select <strong>FTP/FTPS</strong>.</li>
        <li>Enter your server <strong>hostname</strong> and <strong>port</strong> (default 21).</li>
        <li>Enter your <strong>username</strong> and <strong>password</strong>.</li>
        <li>Set a <strong>Base path</strong> to start in a specific directory (e.g. <code>/public_html</code>).</li>
        <li>Check <strong>Use FTPS</strong> if your server supports TLS — strongly recommended.</li>
        <li>Click <strong>Connect</strong>.</li>
      </ol>

      <h2 className="guide-h2">Common hosting providers</h2>
      <div className="guide-compat-grid">
        <div className="guide-compat-card">
          <strong>cPanel hosting</strong>
          <p>Host: your domain or server IP<br />Port: 21 (or 990 for FTPS implicit)<br />Check "Use FTPS" for TLS.</p>
        </div>
        <div className="guide-compat-card">
          <strong>Plesk hosting</strong>
          <p>Host: your domain or server IP<br />Port: 21<br />Username: your Plesk FTP user.</p>
        </div>
        <div className="guide-compat-card">
          <strong>FileZilla Server</strong>
          <p>Self-hosted. Enable FTPS in FileZilla Server settings. Use the server IP and your configured port.</p>
        </div>
        <div className="guide-compat-card">
          <strong>vsftpd / ProFTPD</strong>
          <p>Linux FTP daemons. Enable TLS in config: <code>ssl_enable=YES</code> (vsftpd) or <code>TLSEngine on</code> (ProFTPD).</p>
        </div>
      </div>

      <h2 className="guide-h2">Security warning</h2>
      <p className="guide-note">Plain FTP sends your password and all file contents in cleartext — anyone on the network can read them. Always enable FTPS (TLS) or use SFTP instead. BucketFox supports both SFTP and FTPS.</p>
    </div>
  );
}
