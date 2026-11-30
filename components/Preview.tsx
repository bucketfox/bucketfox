"use client";

import { useEffect, useRef, useState } from "react";
import { formatBytes, previewKind } from "@/lib/format";
import type { FileEntry, StorageProvider } from "@/lib/providers";
import { Modal } from "./Modal";

export function Preview({ provider, file, onClose }: { provider: StorageProvider; file: FileEntry; onClose: () => void }) {
  const kind = previewKind(file.name);
  const [url, setUrl] = useState<string | null>(null);
  const [text, setText] = useState<{ text: string; truncated: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setUrl(null);
    setText(null);
    setError(null);

    (async () => {
      try {
        if (kind === "text") {
          const t = await provider.readText(file.key);
          if (!cancelled) setText(t);
        } else if (kind !== "none") {
          const u = await provider.getObjectUrl(file.key, false);
          if (!cancelled) {
            // Track blob URLs so we can revoke them on unmount
            if (u.startsWith("blob:")) blobUrlRef.current = u;
            setUrl(u);
          }
        }
      } catch (err) {
        if (!cancelled) setError(provider.describeError(err).message);
      }
    })();

    return () => {
      cancelled = true;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [provider, file.key, kind]);

  async function download() {
    try {
      const url = await provider.getObjectUrl(file.key, true);
      if (url) {
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        // Revoke blob URLs after a short delay
        if (url.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
    } catch (err) {
      setError(provider.describeError(err).message);
    }
  }

  return (
    <Modal title={file.name} onClose={onClose} wide>
      <div className="preview">
        {error && <p className="alert bad">{error}</p>}
        {kind === "none" && <p className="muted">No preview for this file type. You can still download it.</p>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {kind === "image" && url && <img src={url} alt={file.name} />}
        {kind === "video" && url && <video src={url} controls autoPlay />}
        {kind === "audio" && url && <audio src={url} controls autoPlay />}
        {kind === "pdf" && url && <iframe src={url} title={file.name} />}
        {kind === "text" && text && (
          <>
            <pre className="code text-preview">{text.text}</pre>
            {text.truncated && <p className="muted">Showing the first 512 KB.</p>}
          </>
        )}
        {kind !== "none" && !url && !text && !error && <p className="muted">Loading preview…</p>}
      </div>
      <div className="row between">
        <span className="muted">{formatBytes(file.size)}</span>
        <button type="button" className="btn primary" onClick={download}>Download</button>
      </div>
    </Modal>
  );
}
