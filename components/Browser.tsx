"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Connection } from "@/lib/connection";
import { clearConnection } from "@/lib/connection";
import { createProvider } from "@/lib/createprovider";
import { fileIcon, formatBytes, formatDate } from "@/lib/format";
import type { Entry, FileEntry, StorageProvider } from "@/lib/providers";
import { CorsHelp } from "./CorsHelp";
import { Preview } from "./Preview";
import { ShareDialog } from "./ShareDialog";

type UploadStatus = "queued" | "uploading" | "done" | "error" | "cancelled";
type UploadItem = { id: number; name: string; size: number; loaded: number; status: UploadStatus; error?: string };
type Failure = { message: string; maybeCors: boolean };

const UPLOAD_WORKERS = 4;

const PROVIDER_META: Record<string, { label: string; color: string; icon: string }> = {
  s3:     { label: "AWS S3",      color: "#FF9900", icon: "☁️" },
  azure:  { label: "Azure Blob",  color: "#0078D4", icon: "🔷" },
  gcp:    { label: "GCP Storage", color: "#34A853", icon: "🟢" },
  sftp:   { label: "SFTP",        color: "#6B4FA0", icon: "🖥️" },
  webdav: { label: "WebDAV",      color: "#0082C9", icon: "🌐" },
  ftp:    { label: "FTP/FTPS",    color: "#E65100", icon: "📡" },
};

function prefixFromHash(): string {
  try { return decodeURIComponent(window.location.hash.slice(1)); } catch { return ""; }
}
function goTo(prefix: string) { window.location.hash = prefix ? encodeURIComponent(prefix) : ""; }

export function Browser({ connection, onDisconnect }: { connection: Connection; onDisconnect: () => void }) {
  const provider = useMemo<StorageProvider>(() => createProvider(connection), [connection]);
  const pmeta = PROVIDER_META[connection.provider] ?? { label: connection.provider, color: "#666", icon: "🗄️" };

  const [prefix, setPrefix] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [nextToken, setNextToken] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [preview, setPreview] = useState<FileEntry | null>(null);
  const [share, setShare] = useState<FileEntry | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [timeoutWarn, setTimeoutWarn] = useState(false);

  const prefixRef = useRef(prefix);
  const loadSeq = useRef(0);
  const uploadSeq = useRef(0);
  const activeUploads = useRef(new Map<number, { abort(): void }>());
  const cancelled = useRef(new Set<number>());
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const lastActivityRef = useRef(Date.now());

  // Session auto-logout
  useEffect(() => {
    const timeout = connection.sessionTimeout;
    if (!timeout) return;
    const ms = timeout * 60 * 1000;
    const warnMs = ms - 60_000;

    const activity = () => { lastActivityRef.current = Date.now(); setTimeoutWarn(false); };
    window.addEventListener("mousemove", activity);
    window.addEventListener("keydown", activity);

    const interval = setInterval(() => {
      const idle = Date.now() - lastActivityRef.current;
      if (idle >= ms) {
        clearConnection();
        window.location.hash = "";
        onDisconnect();
      } else if (idle >= warnMs) {
        setTimeoutWarn(true);
      }
    }, 10_000);

    return () => {
      window.removeEventListener("mousemove", activity);
      window.removeEventListener("keydown", activity);
      clearInterval(interval);
    };
  }, [connection.sessionTimeout, onDisconnect]);

  // Sync prefix from URL hash
  useEffect(() => {
    const sync = () => setPrefix(prefixFromHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const load = useCallback(async (p: string) => {
    const seq = ++loadSeq.current;
    setLoading(true);
    setFailure(null);
    setSelected(new Set());
    try {
      const page = await provider.listPage(p);
      if (seq !== loadSeq.current) return;
      setEntries(page.entries);
      setNextToken(page.nextToken);
    } catch (err) {
      if (seq !== loadSeq.current) return;
      setEntries([]);
      setNextToken(undefined);
      setFailure(provider.describeError(err));
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, [provider]);

  useEffect(() => {
    prefixRef.current = prefix;
    setFilter("");
    void load(prefix);
  }, [prefix, load]);

  async function loadMore() {
    if (!nextToken) return;
    const seq = loadSeq.current;
    setLoading(true);
    try {
      const page = await provider.listPage(prefix, nextToken);
      if (seq !== loadSeq.current) return;
      setEntries((e) => [...e, ...page.entries]);
      setNextToken(page.nextToken);
    } catch (err) {
      setFailure(provider.describeError(err));
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? entries.filter((e) => e.name.toLowerCase().includes(q)) : entries;
  }, [entries, filter]);

  const stats = useMemo(() => {
    let folders = 0, files = 0, bytes = 0;
    for (const e of entries) {
      if (e.kind === "folder") folders++;
      else { files++; bytes += e.size; }
    }
    return { folders, files, bytes };
  }, [entries]);

  // ── uploads ──

  function patchUpload(id: number, patch: Partial<UploadItem>) {
    setUploads((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }

  async function uploadFiles(files: File[]) {
    if (!files.length) return;
    const base = prefix;
    const jobs = files.map((file) => ({
      id: ++uploadSeq.current,
      file,
      key: base + (file.webkitRelativePath || file.name),
    }));
    setUploads((list) => [
      ...jobs.map((j) => ({ id: j.id, name: j.key.slice(base.length), size: j.file.size, loaded: 0, status: "queued" as const })),
      ...list,
    ]);

    let next = 0;
    const worker = async () => {
      while (next < jobs.length) {
        const job = jobs[next++]!;
        if (cancelled.current.has(job.id)) continue;
        patchUpload(job.id, { status: "uploading" });
        const handle = provider.upload(job.key, job.file, (loaded) => patchUpload(job.id, { loaded }));
        activeUploads.current.set(job.id, handle);
        try {
          await handle.done();
          patchUpload(job.id, { status: "done", loaded: job.file.size });
        } catch (err) {
          if (cancelled.current.has(job.id)) patchUpload(job.id, { status: "cancelled" });
          else patchUpload(job.id, { status: "error", error: provider.describeError(err).message });
        } finally {
          activeUploads.current.delete(job.id);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(UPLOAD_WORKERS, jobs.length) }, worker));
    if (prefixRef.current === base) void load(base);
  }

  function cancelUpload(id: number) {
    cancelled.current.add(id);
    const h = activeUploads.current.get(id);
    if (h) h.abort();
    else patchUpload(id, { status: "cancelled" });
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const files: File[] = [];
    Array.from(e.dataTransfer.items).forEach((item, i) => {
      if (item.webkitGetAsEntry?.()?.isDirectory) return;
      const f = e.dataTransfer.files[i];
      if (f) files.push(f);
    });
    void uploadFiles(files);
  }

  // ── actions ──

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    try { await fn(); }
    catch (err) { window.alert(provider.describeError(err).message); }
    finally { setBusy(null); }
  }

  function newFolder() {
    const name = window.prompt("New folder name")?.trim().replace(/^\/+|\/+$/g, "");
    if (!name) return;
    void run("Creating folder…", async () => {
      await provider.createFolder(`${prefix}${name}/`);
      await load(prefix);
    });
  }

  function deleteSelected() {
    const keys = Array.from(selected);
    if (!keys.length) return;
    const folders = keys.filter((k) => k.endsWith("/")).length;
    const msg = `Delete ${keys.length} item(s)?` +
      (folders ? `\n\n${folders} folder(s) will be deleted with everything inside.` : "") +
      "\n\nThis cannot be undone.";
    if (!window.confirm(msg)) return;
    void run("Deleting…", async () => {
      const all: string[] = [];
      for (const k of keys) {
        if (k.endsWith("/")) all.push(...(await provider.listAllKeys(k)), k);
        else all.push(k);
      }
      await provider.deleteKeys(Array.from(new Set(all)));
      await load(prefix);
    });
  }

  function rename(file: FileEntry) {
    const name = window.prompt("New name", file.name)?.trim();
    if (!name || name === file.name || name.includes("/")) return;
    void run("Renaming…", async () => {
      await provider.rename(file.key, prefix + name);
      await load(prefix);
    });
  }

  function download(file: FileEntry) {
    void run("Preparing download…", async () => {
      const url = await provider.getObjectUrl(file.key, true);
      if (url) {
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
      }
    });
  }

  function toggle(key: string) {
    setSelected((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  }

  const allSelected = visible.length > 0 && visible.every((e) => selected.has(e.key));
  function toggleAll() { setSelected(allSelected ? new Set() : new Set(visible.map((e) => e.key))); }

  const crumbs = prefix.split("/").filter(Boolean);
  const activeCount = uploads.filter((u) => u.status === "queued" || u.status === "uploading").length;

  return (
    <div className={`browser${dragging ? " dragging" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={onDrop}
    >
      {/* ── Top bar ── */}
      <div className="bar">
        <div className="bucket">
          <span className="provider-badge" style={{ color: pmeta.color, borderColor: pmeta.color }}>
            {pmeta.icon} {pmeta.label}
          </span>
          <span className="bucket-name">{provider.containerName}</span>
          <span className="muted endpoint-label">{provider.endpointLabel}</span>
        </div>
        <div className="bar-actions">
          {timeoutWarn && (
            <span className="timeout-warn">Auto-logout in &lt;1 min</span>
          )}
          <button type="button" className="btn small danger" onClick={() => { clearConnection(); window.location.hash = ""; onDisconnect(); }}>
            Disconnect
          </button>
        </div>
      </div>

      {/* ── Breadcrumbs ── */}
      <nav className="crumbs" aria-label="Folder path">
        <button type="button" className="link" onClick={() => goTo("")}>{provider.containerName}</button>
        {crumbs.map((c, i) => (
          <span key={i}>
            <span className="sep">/</span>
            <button type="button" className="link" onClick={() => goTo(`${crumbs.slice(0, i + 1).join("/")}/`)}>{c}</button>
          </span>
        ))}
      </nav>

      {/* ── Toolbar ── */}
      <div className="toolbar">
        <button type="button" className="btn primary" onClick={() => fileInput.current?.click()}>⬆ Upload files</button>
        <button type="button" className="btn" onClick={() => folderInput.current?.click()}>📁 Upload folder</button>
        <button type="button" className="btn" onClick={newFolder}>+ New folder</button>
        <button type="button" className="btn danger" disabled={!selected.size} onClick={deleteSelected}>
          🗑 Delete{selected.size ? ` (${selected.size})` : ""}
        </button>
        <button type="button" className="btn" onClick={() => load(prefix)} disabled={loading} title="Refresh">↻</button>
        <input className="filter" type="search" placeholder="Filter files…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <input ref={fileInput} type="file" multiple hidden onChange={(e) => { void uploadFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
        <input ref={folderInput} type="file" multiple hidden webkitdirectory="" onChange={(e) => { void uploadFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </div>

      {busy && <p className="alert info">{busy}</p>}
      {failure && (
        <div className="alert bad">
          <p>{failure.message}</p>
          {failure.maybeCors && connection.provider === "s3" && <CorsHelp bucket={provider.containerName} />}
        </div>
      )}

      {/* ── File table ── */}
      <div className="table-wrap">
        <table className="files">
          <thead>
            <tr>
              <th className="col-check"><input type="checkbox" aria-label="Select all" checked={allSelected} onChange={toggleAll} /></th>
              <th>Name</th>
              <th className="col-size">Size</th>
              <th className="col-date">Modified</th>
              <th className="col-actions" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {prefix && (
              <tr className="row-up">
                <td />
                <td colSpan={4}>
                  <button type="button" className="name" onClick={() => goTo(crumbs.length > 1 ? `${crumbs.slice(0, -1).join("/")}/` : "")}>⬆ ..</button>
                </td>
              </tr>
            )}
            {visible.map((e) => (
              <tr key={e.key} className={selected.has(e.key) ? "selected" : undefined}>
                <td className="col-check">
                  <input type="checkbox" aria-label={`Select ${e.name}`} checked={selected.has(e.key)} onChange={() => toggle(e.key)} />
                </td>
                <td>
                  {e.kind === "folder" ? (
                    <button type="button" className="name" onClick={() => goTo(e.key)}>📁 {e.name}</button>
                  ) : (
                    <button type="button" className="name" onClick={() => setPreview(e)} title={e.key}>
                      {fileIcon(e.name)} {e.name}
                      {e.storageClass && e.storageClass !== "STANDARD" && (
                        <span className="badge">{e.storageClass.replace(/_/g, " ").toLowerCase()}</span>
                      )}
                    </button>
                  )}
                </td>
                <td className="col-size">{e.kind === "file" ? formatBytes(e.size) : "—"}</td>
                <td className="col-date">{e.kind === "file" ? formatDate(e.modified) : "—"}</td>
                <td className="col-actions">
                  {e.kind === "file" && (
                    <span className="actions">
                      <button type="button" className="btn small" onClick={() => download(e)}>Download</button>
                      {provider.supportsShare() && (
                        <button type="button" className="btn small" onClick={() => setShare(e)}>Share</button>
                      )}
                      <button type="button" className="btn small" onClick={() => rename(e)}>Rename</button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !failure && visible.length === 0 && (
          <p className="empty">{filter ? "Nothing matches this filter." : "This folder is empty. Drop files here to upload."}</p>
        )}
        {loading && <p className="empty">Loading…</p>}
      </div>

      <div className="foot-row">
        <span className="muted">{stats.folders} folder{stats.folders === 1 ? "" : "s"} · {stats.files} file{stats.files === 1 ? "" : "s"} · {formatBytes(stats.bytes)}{nextToken ? " (more not loaded)" : ""}</span>
        {nextToken && <button type="button" className="btn" onClick={loadMore} disabled={loading}>Load more</button>}
      </div>

      {/* ── Uploads panel ── */}
      {uploads.length > 0 && (
        <aside className="uploads" aria-label="Uploads">
          <div className="uploads-head">
            <div className="uploads-summary">
              <strong>{activeCount ? `Uploading ${activeCount} of ${uploads.filter(u=>u.status!=="cancelled").length}…` : `Done — ${uploads.filter(u=>u.status==="done").length} uploaded`}</strong>
              {activeCount > 0 && (
                <div className="uploads-total-bar">
                  <div className="uploads-total-fill" style={{ width: `${Math.round(uploads.reduce((s,u)=>s+u.loaded,0)/Math.max(1,uploads.reduce((s,u)=>s+u.size,0))*100)}%` }} />
                </div>
              )}
            </div>
            {!activeCount && <button type="button" className="btn small" onClick={() => setUploads([])}>Clear</button>}
          </div>
          <ul>
            {uploads.slice(0, 50).map((u) => (
              <li key={u.id}>
                <div className="up-row">
                  <span className="up-name" title={u.name}>{u.name}</span>
                  {(u.status === "queued" || u.status === "uploading") && (
                    <button type="button" className="link" onClick={() => cancelUpload(u.id)}>Cancel</button>
                  )}
                </div>
                <div className="progress">
                  <div className={`progress-bar ${u.status}`} style={{ width: `${u.size ? Math.min(100, (u.loaded / u.size) * 100) : u.status === "done" ? 100 : 0}%` }} />
                </div>
                <span className={`up-status ${u.status}`}>
                  {u.status === "error" ? u.error : u.status === "uploading" ? `${formatBytes(u.loaded)} / ${formatBytes(u.size)}` : u.status === "done" ? `✓ ${formatBytes(u.size)}` : u.status === "queued" ? "waiting…" : u.status}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {dragging && <div className="dropzone"><span className="dropzone-icon">⬆</span> Drop files to upload{prefix ? ` → /${prefix}` : ""}</div>}
      {preview && <Preview provider={provider} file={preview} onClose={() => setPreview(null)} />}
      {share && <ShareDialog provider={provider} file={share} onClose={() => setShare(null)} />}
    </div>
  );
}
