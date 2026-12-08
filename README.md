<p align="center">
  <img src="public/logo.png" alt="BucketFox" height="56"/>
</p>

<p align="center">
  <a href="https://bucketfox.dev"><img src="https://img.shields.io/badge/Live%20Demo-bucketfox.dev-0f766e?style=flat-square&logo=vercel&logoColor=white" alt="Live Demo"/></a>
  <a href="https://github.com/bucketfox/bucketfox/releases"><img src="https://img.shields.io/github/v/release/bucketfox/bucketfox?style=flat-square&color=0f766e&label=Desktop%20App" alt="Release"/></a>
  <img src="https://img.shields.io/badge/Providers-6-0f766e?style=flat-square" alt="6 providers"/>
  <img src="https://img.shields.io/badge/License-MIT-0f766e?style=flat-square" alt="MIT License"/>
</p>

<p align="center">
  <img src="public/social-preview.png" alt="BucketFox social preview" width="720"/>
</p>

---

**Free, open-source cloud storage browser for AWS S3, Azure Blob, GCP, SFTP, WebDAV and FTP.**

Browse, upload, preview and share files across 6 storage providers — all from one browser tab. No account needed. For S3, Azure and GCP your credentials never leave your device.

🌐 **Live:** [bucketfox.dev](https://bucketfox.dev) &nbsp;·&nbsp; 📦 **Desktop app:** [Releases →](https://github.com/bucketfox/bucketfox/releases)

---

## Providers

| Provider | Auth | Data path |
|---|---|---|
| ☁ AWS S3 | Access key + secret | Browser → S3 direct |
| ⬡ Azure Blob | SAS token URL | Browser → Azure direct |
| ◉ Google Cloud Storage | HMAC key pair | Browser → GCS direct |
| ⇄ SFTP | Password or private key | Browser → Server proxy → SFTP |
| 🌐 WebDAV | Username + password | Browser → Server proxy → WebDAV |
| 📡 FTP / FTPS | Username + password | Browser → Server proxy → FTP |

> S3-compatible providers also supported: **Cloudflare R2, MinIO, Backblaze B2, Wasabi** — just set a custom endpoint.

---

## Features

- **Drag-and-drop bulk upload** — drop files or entire folders, 4 parallel workers, real-time per-file progress
- **In-browser preview** — images, video, audio, PDF, text and code
- **Presigned share links** — expiry from 1 hour to 7 days (S3)
- **Saved connection profiles** — up to 8 profiles in localStorage
- **Auto session timeout** — credentials auto-clear after inactivity (15 min – 4 hours)
- **Dark / light mode** — manual toggle + follows OS preference
- **Desktop app** — Linux, macOS and Windows via Electron
- **Security headers** — HSTS, CSP, X-Frame-Options on every response
- **Hardened server proxy** — blocks internal network addresses (SSRF), same-site only, rate limited (30 req / IP / min by default)

---

## Deploy (web)

### Vercel (recommended — one click)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/bucketfox/bucketfox)

### Manual

```bash
npm run build      # Next.js production build in .next/
npm start          # Start the production server
```

Deploy to **Vercel, Railway, Render** or any Node.js host. The `railway.json` and `render.yaml` files are included.

### Server proxy security

SFTP, WebDAV and FTP go through the app's own server. On a public deployment it is protected by default:

- **No internal network access** — the proxy refuses private, loopback, link-local (cloud metadata) and other internal addresses, so your server can't be used to reach its own network. On a private self-hosted install where users need a NAS or other LAN host, set `BUCKETFOX_ALLOW_PRIVATE_HOSTS=true`. The desktop app already allows this.
- **Same-site only** — other websites can't call the proxy. List extra origins in `BUCKETFOX_ALLOWED_ORIGINS`.
- **Rate limited** — 30 requests per client IP per minute (`BUCKETFOX_RATE_LIMIT_PER_MIN`). Set `TRUSTED_PROXY_HOPS` to the number of reverse proxies in front of the app so the real client IP is used. The counter lives in memory, so on Vercel and other serverless or multi-instance hosts it applies per instance; use a single instance (Railway, Render, VPS) for a strict limit.
- **FTPS certificates are verified** — users can opt in to self-signed certificates per connection.

All settings are documented in [`.env.example`](.env.example).

---

## Desktop app

Pre-built installers are on the [Releases page](https://github.com/bucketfox/bucketfox/releases).

| Platform | Format |
|---|---|
| Linux | AppImage (portable), `.deb` (Ubuntu/Debian) |
| macOS | `.dmg` |
| Windows | NSIS installer, portable `.exe` |

### Build desktop app locally

```bash
# Linux
npm run electron:build:linux

# macOS
npm run electron:build:mac

# Windows
npm run electron:build:win

# All platforms
npm run electron:build:all
```

Output goes to `dist-electron/`.

> **Linux users:** The AppImage is the easiest — just `chmod +x BucketFox-*.AppImage && ./BucketFox-*.AppImage`, no install needed.

---

## Provider setup guides

Full setup instructions are in the app at [/docs](https://bucketfox.dev/docs). Quick references:

<details>
<summary><b>AWS S3 — CORS + IAM</b></summary>

**CORS policy** (paste into S3 → Bucket → Permissions → CORS):
```json
[{
  "AllowedHeaders": ["*"],
  "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
  "AllowedOrigins": ["https://bucketfox.dev"],
  "ExposeHeaders": ["ETag", "Content-Length"]
}]
```

**IAM key** — limit to one bucket:
```json
{
  "Effect": "Allow",
  "Action": ["s3:ListBucket","s3:GetObject","s3:PutObject","s3:DeleteObject"],
  "Resource": ["arn:aws:s3:::YOUR-BUCKET","arn:aws:s3:::YOUR-BUCKET/*"]
}
```
</details>

<details>
<summary><b>Azure Blob — SAS token</b></summary>

1. Azure portal → Storage account → Containers → your container → **Shared access tokens**
2. Permissions: **Read, Write, Delete, List**
3. Set an expiry date, click **Generate SAS token and URL**
4. Paste the **Blob SAS URL** into BucketFox
</details>

<details>
<summary><b>Google Cloud Storage — HMAC keys</b></summary>

1. GCS Console → Settings → **Interoperability** → enable
2. Create an HMAC key for a service account
3. Set endpoint to `https://storage.googleapis.com` in BucketFox
4. Use the HMAC access key + secret as your S3 key pair
</details>

<details>
<summary><b>SFTP — security tips</b></summary>

- Create a **dedicated SFTP user** — never use root or your main account
- Restrict with `ChrootDirectory` in `sshd_config`
- Prefer **SSH key auth** over password auth
- This app must be served over **HTTPS** in production
</details>

---

## Security model

| Provider | Your credentials go to |
|---|---|
| S3, Azure, GCP | **Your storage only** — BucketFox servers never see them |
| SFTP, WebDAV, FTP | BucketFox server proxy (HTTPS only, never logged or stored) |

All pages served with:
- `Strict-Transport-Security` (HSTS)
- `Content-Security-Policy` (CSP)
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`

---

## Tech stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript
- **S3/Azure/GCP:** Browser-side SDKs (`@aws-sdk/client-s3`, `@azure/storage-blob`)
- **SFTP:** `ssh2-sftp-client` (server-side API route)
- **WebDAV:** `webdav` npm package (server-side API route)
- **FTP/FTPS:** `basic-ftp` (server-side API route)
- **Desktop:** Electron 33 + electron-builder

---

## Contributing

Issues and PRs are welcome. Please open an issue before large changes.

```bash
npm run dev      # development server
npm run build    # production build
npm run lint     # lint
```

---

## License

MIT © BucketFox
