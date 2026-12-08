"use client";

import { useEffect, useState } from "react";
import {
  type AzureConnection,
  type Connection,
  connectionDisplayName,
  deleteProfile,
  type FtpConnection,
  type GcpConnection,
  loadProfiles,
  saveConnection,
  saveProfile,
  type S3Connection,
  type SftpConnection,
  type WebDavConnection,
} from "@/lib/connection";
import { createProvider } from "@/lib/createprovider";
import { CorsHelp } from "./CorsHelp";

type ProviderType = "s3" | "azure" | "gcp" | "sftp" | "webdav" | "ftp";

const PROVIDERS: { type: ProviderType; label: string; icon: string; desc: string; color: string; soft: string }[] = [
  { type: "s3", label: "AWS S3", icon: "☁️", desc: "S3 & compatible (R2, MinIO…)", color: "#FF9900", soft: "rgba(255,153,0,0.1)" },
  { type: "azure", label: "Azure Blob", icon: "🔷", desc: "Azure Blob Storage (SAS)", color: "#0078D4", soft: "rgba(0,120,212,0.1)" },
  { type: "gcp", label: "GCP Storage", icon: "🟢", desc: "Google Cloud (HMAC keys)", color: "#34A853", soft: "rgba(52,168,83,0.1)" },
  { type: "sftp",   label: "SFTP",     icon: "🖥️", desc: "SSH File Transfer Protocol",  color: "#6B4FA0", soft: "rgba(107,79,160,0.1)" },
  { type: "webdav", label: "WebDAV",   icon: "🌐", desc: "Nextcloud, ownCloud, NAS…",   color: "#0082C9", soft: "rgba(0,130,201,0.1)" },
  { type: "ftp",    label: "FTP/FTPS", icon: "📡", desc: "Any FTP or FTPS server",       color: "#E65100", soft: "rgba(230,81,0,0.1)" },
];

const AWS_REGIONS = [
  "us-east-1","us-east-2","us-west-1","us-west-2","ap-south-1","ap-south-2",
  "ap-southeast-1","ap-southeast-2","ap-northeast-1","ap-northeast-2","ca-central-1",
  "eu-west-1","eu-west-2","eu-west-3","eu-central-1","eu-north-1","sa-east-1","me-south-1",
];

const TIMEOUT_OPTIONS = [
  { label: "No auto-logout", value: 0 },
  { label: "15 minutes", value: 15 },
  { label: "30 minutes", value: 30 },
  { label: "1 hour", value: 60 },
  { label: "4 hours", value: 240 },
];

function defaultS3(): S3Connection {
  return { provider: "s3", accessKeyId: "", secretAccessKey: "", sessionToken: "", region: "us-east-1", bucket: "", endpoint: "", remember: false, sessionTimeout: 0 };
}
function defaultAzure(): AzureConnection {
  return { provider: "azure", accountName: "", container: "", sasToken: "", remember: false, sessionTimeout: 0 };
}
function defaultGcp(): GcpConnection {
  return { provider: "gcp", hmacKey: "", hmacSecret: "", bucket: "", remember: false, sessionTimeout: 0 };
}
function defaultSftp(): SftpConnection {
  return { provider: "sftp", host: "", port: 22, username: "", password: "", privateKey: "", basePath: "/", remember: false, sessionTimeout: 0 };
}
function defaultWebDav(): WebDavConnection {
  return { provider: "webdav", url: "", username: "", password: "", basePath: "/", remember: false, sessionTimeout: 0 };
}
function defaultFtp(): FtpConnection {
  return { provider: "ftp", host: "", port: 21, username: "", password: "", secure: false, basePath: "/", remember: false, sessionTimeout: 0 };
}

export function ConnectForm({ onConnected }: { onConnected: (c: Connection) => void }) {
  const [provider, setProvider] = useState<ProviderType>("s3");
  const [s3, setS3] = useState(defaultS3());
  const [azure, setAzure] = useState(defaultAzure());
  const [gcp, setGcp] = useState(defaultGcp());
  const [sftp, setSftp] = useState(defaultSftp());
  const [webdav, setWebDav] = useState(defaultWebDav());
  const [ftp, setFtp] = useState(defaultFtp());
  const [advanced, setAdvanced] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCors, setShowCors] = useState(false);
  const [profiles, setProfiles] = useState<Connection[]>([]);

  useEffect(() => { setProfiles(loadProfiles()); }, []);

  const pInfo = PROVIDERS.find((p) => p.type === provider)!;

  function getConn(): Connection {
    switch (provider) {
      case "s3": return { ...s3, sessionToken: s3.sessionToken?.trim() || undefined, endpoint: s3.endpoint?.trim() || undefined };
      case "azure": return azure;
      case "gcp": return gcp;
      case "sftp": return { ...sftp, password: sftp.password?.trim() || undefined, privateKey: sftp.privateKey?.trim() || undefined };
      case "webdav": return { ...webdav };
      case "ftp": return { ...ftp };
    }
  }

  function loadProfileConn(c: Connection) {
    switch (c.provider) {
      case "s3": setS3(c as S3Connection); setProvider("s3"); break;
      case "azure": setAzure(c as AzureConnection); setProvider("azure"); break;
      case "gcp": setGcp(c as GcpConnection); setProvider("gcp"); break;
      case "sftp":   setSftp(c as SftpConnection); setProvider("sftp"); break;
      case "webdav": setWebDav(c as WebDavConnection); setProvider("webdav"); break;
      case "ftp":    setFtp(c as FtpConnection); setProvider("ftp"); break;
    }
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setShowCors(false);
    const conn = getConn();
    try {
      await createProvider(conn).testConnection();
      saveConnection(conn);
      saveProfile(conn);
      setProfiles(loadProfiles());
      onConnected(conn);
    } catch (err) {
      const p = createProvider(conn);
      const d = p.describeError(err);
      setError(d.message);
      if (d.maybeCors) setShowCors(true);
    } finally {
      setBusy(false);
    }
  }

  function removeProfile(c: Connection, e: React.MouseEvent) {
    e.stopPropagation();
    deleteProfile(connectionDisplayName(c));
    setProfiles(loadProfiles());
  }

  return (
    <div className="connect">
      <section className="hero">
        <h1>Multi-Cloud Storage Browser</h1>
        <p className="lead">Browse, upload, preview and share files across AWS S3, Azure, GCP, and SFTP. Keys stay in this browser — files go directly to your storage.</p>
      </section>

      <div className="card">
        {/* ── Provider tabs ── */}
        <div className="provider-grid">
          {PROVIDERS.map((p) => (
            <button
              key={p.type}
              type="button"
              className={`provider-btn${provider === p.type ? " selected" : ""}`}
              style={provider === p.type ? { borderColor: p.color, background: p.soft } : {}}
              onClick={() => { setProvider(p.type); setError(null); setShowCors(false); }}
            >
              <span className="prov-icon">{p.icon}</span>
              <span className="prov-name" style={provider === p.type ? { color: p.color } : {}}>{p.label}</span>
              <span className="prov-desc">{p.desc}</span>
            </button>
          ))}
        </div>

        <form onSubmit={submit}>
          <h2 className="form-heading" style={{ color: pInfo.color }}>{pInfo.icon} {pInfo.label}</h2>

          {/* ── Trust banner ── */}
          {(provider === "sftp" || provider === "webdav" || provider === "ftp") ? (
            <div className="trust-banner trust-server">
              <span className="trust-icon">⚠️</span>
              <span><strong>Server-side connection:</strong> Your credentials are sent from your browser to <em>this server</em> over HTTPS, which then connects to your {provider === "sftp" ? "SFTP" : provider === "ftp" ? "FTP" : "WebDAV"} host. Use a dedicated user with minimal permissions.</span>
            </div>
          ) : (
            <div className="trust-banner trust-browser">
              <span className="trust-icon">🔒</span>
              <span><strong>Browser-only:</strong> Your credentials go directly from this browser to {provider === "s3" ? "AWS" : provider === "azure" ? "Azure" : "Google Cloud"}. This server never sees them.</span>
            </div>
          )}

          {/* ── AWS S3 fields ── */}
          {provider === "s3" && (
            <>
              <div className="grid2">
                <label>Bucket name<input required value={s3.bucket} onChange={(e) => setS3((f) => ({ ...f, bucket: e.target.value }))} placeholder="my-bucket" autoComplete="off" spellCheck={false} /></label>
                <label>Region<input required list="aws-regions" value={s3.region} onChange={(e) => setS3((f) => ({ ...f, region: e.target.value }))} autoComplete="off" spellCheck={false} />
                  <datalist id="aws-regions">{AWS_REGIONS.map((r) => <option key={r} value={r} />)}</datalist>
                </label>
                <label>Access key ID<input required value={s3.accessKeyId} onChange={(e) => setS3((f) => ({ ...f, accessKeyId: e.target.value }))} placeholder="AKIA…" autoComplete="off" spellCheck={false} /></label>
                <label>Secret access key<input required type="password" value={s3.secretAccessKey} onChange={(e) => setS3((f) => ({ ...f, secretAccessKey: e.target.value }))} autoComplete="off" /></label>
              </div>
              <button type="button" className="link adv-toggle" onClick={() => setAdvanced((a) => !a)}>{advanced ? "▾" : "▸"} Advanced options</button>
              {advanced && (
                <div className="grid2 adv-fields">
                  <label>Session token <span className="muted">(temporary credentials)</span><input value={s3.sessionToken} onChange={(e) => setS3((f) => ({ ...f, sessionToken: e.target.value }))} autoComplete="off" /></label>
                  <label>Custom endpoint <span className="muted">(R2, MinIO, Wasabi)</span><input value={s3.endpoint} onChange={(e) => setS3((f) => ({ ...f, endpoint: e.target.value }))} placeholder="https://…" autoComplete="off" spellCheck={false} /></label>
                </div>
              )}
            </>
          )}

          {/* ── Azure Blob fields ── */}
          {provider === "azure" && (
            <>
              <div className="grid2">
                <label>Storage account name<input required value={azure.accountName} onChange={(e) => setAzure((f) => ({ ...f, accountName: e.target.value }))} placeholder="myaccount" autoComplete="off" spellCheck={false} /></label>
                <label>Container name<input required value={azure.container} onChange={(e) => setAzure((f) => ({ ...f, container: e.target.value }))} placeholder="my-container" autoComplete="off" spellCheck={false} /></label>
              </div>
              <label>SAS token <span className="muted">(container-level read/write/delete/list)</span>
                <input required value={azure.sasToken} onChange={(e) => setAzure((f) => ({ ...f, sasToken: e.target.value }))} placeholder="sv=2023-01-03&ss=b&…" autoComplete="off" spellCheck={false} />
              </label>
              <p className="field-hint">Generate from Azure Portal → Storage account → <em>Shared access signature</em> → enable Blob service, Container + Object resource types, all permissions, then copy the SAS token (the part after <code>?</code>).</p>
            </>
          )}

          {/* ── GCP Storage fields ── */}
          {provider === "gcp" && (
            <>
              <div className="grid2">
                <label>Bucket name<input required value={gcp.bucket} onChange={(e) => setGcp((f) => ({ ...f, bucket: e.target.value }))} placeholder="my-bucket" autoComplete="off" spellCheck={false} /></label>
                <label>HMAC access key ID<input required value={gcp.hmacKey} onChange={(e) => setGcp((f) => ({ ...f, hmacKey: e.target.value }))} placeholder="GOOG1E…" autoComplete="off" spellCheck={false} /></label>
                <label>HMAC secret<input required type="password" value={gcp.hmacSecret} onChange={(e) => setGcp((f) => ({ ...f, hmacSecret: e.target.value }))} autoComplete="off" /></label>
              </div>
              <p className="field-hint">Create HMAC keys: GCP Console → Cloud Storage → Settings → <em>Interoperability</em> → Create HMAC key. Then set a CORS rule on the bucket.</p>
            </>
          )}

          {/* ── SFTP fields ── */}
          {provider === "sftp" && (
            <>
            <div className="sftp-security-tips">
              <strong>Security tips for SFTP:</strong>
              <ul>
                <li>Create a <em>dedicated SFTP user</em> — do not use root or your main account.</li>
                <li>Restrict that user&apos;s home directory with <code>ChrootDirectory</code> in sshd_config.</li>
                <li>Prefer SSH key auth over password auth.</li>
                <li>This app must be served over <strong>HTTPS</strong> in production.</li>
              </ul>
            </div>

              <div className="grid2">
                <label>Host<input required value={sftp.host} onChange={(e) => setSftp((f) => ({ ...f, host: e.target.value }))} placeholder="sftp.example.com" autoComplete="off" spellCheck={false} /></label>
                <label>Port<input required type="number" min={1} max={65535} value={sftp.port} onChange={(e) => setSftp((f) => ({ ...f, port: Number(e.target.value) }))} /></label>
                <label>Username<input required value={sftp.username} onChange={(e) => setSftp((f) => ({ ...f, username: e.target.value }))} autoComplete="off" spellCheck={false} /></label>
                <label>Password <span className="muted">(or leave blank for key auth)</span><input type="password" value={sftp.password} onChange={(e) => setSftp((f) => ({ ...f, password: e.target.value }))} autoComplete="off" /></label>
                <label className="span2">Base path <span className="muted">(root directory to browse)</span><input required value={sftp.basePath} onChange={(e) => setSftp((f) => ({ ...f, basePath: e.target.value }))} placeholder="/home/user" autoComplete="off" spellCheck={false} /></label>
              </div>
              <button type="button" className="link adv-toggle" onClick={() => setAdvanced((a) => !a)}>{advanced ? "▾" : "▸"} Private key auth</button>
              {advanced && (
                <label className="adv-fields">Private key (PEM)
                  <textarea rows={6} className="code" value={sftp.privateKey} onChange={(e) => setSftp((f) => ({ ...f, privateKey: e.target.value }))} placeholder="-----BEGIN RSA PRIVATE KEY-----&#10;…" spellCheck={false} />
                </label>
              )}
            </>
          )}

          {/* ── WebDAV fields ── */}
          {provider === "webdav" && (
            <>
              <div className="fields">
                <label className="span2">WebDAV URL<input required value={webdav.url} onChange={(e) => setWebDav((f) => ({ ...f, url: e.target.value }))} placeholder="https://nextcloud.example.com/remote.php/dav/files/username/" autoComplete="off" spellCheck={false} /></label>
                <label>Username<input required value={webdav.username} onChange={(e) => setWebDav((f) => ({ ...f, username: e.target.value }))} autoComplete="off" spellCheck={false} /></label>
                <label>Password<input required type="password" value={webdav.password} onChange={(e) => setWebDav((f) => ({ ...f, password: e.target.value }))} autoComplete="off" /></label>
                <label className="span2">Base path <span className="muted">(optional sub-path to browse)</span><input value={webdav.basePath} onChange={(e) => setWebDav((f) => ({ ...f, basePath: e.target.value }))} placeholder="/" autoComplete="off" spellCheck={false} /></label>
              </div>
            </>
          )}

          {/* ── FTP/FTPS fields ── */}
          {provider === "ftp" && (
            <>
              <div className="fields">
                <label>Host<input required value={ftp.host} onChange={(e) => setFtp((f) => ({ ...f, host: e.target.value }))} placeholder="ftp.example.com" autoComplete="off" spellCheck={false} /></label>
                <label>Port<input required type="number" min={1} max={65535} value={ftp.port} onChange={(e) => setFtp((f) => ({ ...f, port: Number(e.target.value) }))} /></label>
                <label>Username<input required value={ftp.username} onChange={(e) => setFtp((f) => ({ ...f, username: e.target.value }))} autoComplete="off" spellCheck={false} /></label>
                <label>Password<input required type="password" value={ftp.password} onChange={(e) => setFtp((f) => ({ ...f, password: e.target.value }))} autoComplete="off" /></label>
                <label className="span2">Base path <span className="muted">(root directory to browse)</span><input required value={ftp.basePath} onChange={(e) => setFtp((f) => ({ ...f, basePath: e.target.value }))} placeholder="/" autoComplete="off" spellCheck={false} /></label>
                <label className="span2 check"><input type="checkbox" checked={ftp.secure} onChange={(e) => setFtp((f) => ({ ...f, secure: e.target.checked }))} /> Use FTPS (TLS/SSL encryption) <span className="muted">— recommended when available</span></label>
                {ftp.secure && (
                  <label className="span2 check"><input type="checkbox" checked={ftp.allowSelfSigned ?? false} onChange={(e) => setFtp((f) => ({ ...f, allowSelfSigned: e.target.checked }))} /> Allow self-signed certificate <span className="muted">— insecure: only for servers you control, the connection could be intercepted</span></label>
                )}
              </div>
            </>
          )}

          {/* ── Common options ── */}
          <div className="common-opts">
            <label className="check">
              <input type="checkbox" checked={getConn().remember} onChange={(e) => {
                const v = e.target.checked;
                switch (provider) {
                  case "s3": setS3((f) => ({ ...f, remember: v })); break;
                  case "azure": setAzure((f) => ({ ...f, remember: v })); break;
                  case "gcp": setGcp((f) => ({ ...f, remember: v })); break;
                  case "sftp":   setSftp((f)   => ({ ...f, remember: v })); break;
                  case "webdav": setWebDav((f) => ({ ...f, remember: v })); break;
                  case "ftp":    setFtp((f)    => ({ ...f, remember: v })); break;
                }
              }} />
              Remember on this device <span className="muted">(otherwise forgotten when you close the tab)</span>
            </label>
            <label className="select-label">
              Auto-logout
              <select value={getConn().sessionTimeout ?? 0} onChange={(e) => {
                const v = Number(e.target.value);
                switch (provider) {
                  case "s3": setS3((f) => ({ ...f, sessionTimeout: v })); break;
                  case "azure": setAzure((f) => ({ ...f, sessionTimeout: v })); break;
                  case "gcp": setGcp((f) => ({ ...f, sessionTimeout: v })); break;
                  case "sftp":   setSftp((f)   => ({ ...f, sessionTimeout: v })); break;
                  case "webdav": setWebDav((f) => ({ ...f, sessionTimeout: v })); break;
                  case "ftp":    setFtp((f)    => ({ ...f, sessionTimeout: v })); break;
                }
              }}>
                {TIMEOUT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          </div>

          {error && <p className="alert bad">{error}</p>}
          {showCors && provider === "s3" && <CorsHelp bucket={provider === "s3" ? s3.bucket : ""} />}

          <div className="form-actions">
            <button className="btn primary btn-connect" disabled={busy} style={busy ? {} : { background: pInfo.color, borderColor: pInfo.color }}>
              {busy ? "⏳ Connecting…" : `Connect to ${pInfo.label} →`}
            </button>
            {provider === "s3" && (
              <span className="cors-link">
                <button type="button" className="link" onClick={() => setShowCors((s) => !s)}>
                  {showCors ? "Hide" : "Need help with"} CORS setup
                </button>
              </span>
            )}
          </div>

          <p className="note">🔒 Credentials are stored only in this browser. For S3, use a key limited to <code>s3:ListBucket</code>, <code>s3:GetObject</code>, <code>s3:PutObject</code>, <code>s3:DeleteObject</code>.</p>
        </form>
      </div>

      {/* ── Saved profiles ── */}
      {profiles.length > 0 && (
        <div className="profiles-section">
          <h3 className="profiles-heading">Saved profiles</h3>
          <div className="profiles-list">
            {profiles.map((c) => {
              const pData = PROVIDERS.find((p) => p.type === c.provider)!;
              return (
                <button key={connectionDisplayName(c)} type="button" className="profile-card" onClick={() => loadProfileConn(c)}>
                  <span className="profile-icon" style={{ color: pData.color }}>{pData.icon}</span>
                  <span className="profile-info">
                    <span className="profile-name">{connectionDisplayName(c)}</span>
                    <span className="profile-type">{pData.label}</span>
                  </span>
                  <span className="profile-del" title="Remove profile" onClick={(e) => removeProfile(c, e)}>✕</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
