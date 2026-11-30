"use client";

import { useState } from "react";
import type { FileEntry, StorageProvider } from "@/lib/providers";
import { Modal } from "./Modal";

const OPTIONS = [
  { label: "1 hour", seconds: 3600 },
  { label: "1 day", seconds: 86400 },
  { label: "7 days (maximum)", seconds: 604800 },
];

export function ShareDialog({ provider, file, onClose }: { provider: StorageProvider; file: FileEntry; onClose: () => void }) {
  const [seconds, setSeconds] = useState(86400);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function create() {
    setError(null);
    try {
      const url = await provider.shareUrl(file.key, seconds);
      setLink(url);
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      } catch {}
    } catch (err) {
      setError(provider.describeError(err).message);
    }
  }

  const isAzure = provider.providerType === "azure";

  return (
    <Modal title={`Share "${file.name}"`} onClose={onClose}>
      <p className="muted">Anyone with the link can download this file. No login needed.</p>

      {!isAzure && (
        <label>
          Link expires after
          <select value={seconds} onChange={(e) => { setSeconds(Number(e.target.value)); setLink(null); setCopied(false); }}>
            {OPTIONS.map((o) => <option key={o.seconds} value={o.seconds}>{o.label}</option>)}
          </select>
        </label>
      )}
      {isAzure && (
        <p className="alert info">Azure links expire when your SAS token expires.</p>
      )}

      {error && <p className="alert bad">{error}</p>}
      {link && (
        <>
          <textarea className="code" readOnly rows={4} value={link} onFocus={(e) => e.currentTarget.select()} />
          {copied && <p className="alert ok">Link copied to clipboard.</p>}
        </>
      )}
      <div className="row end">
        <button type="button" className="btn primary" onClick={create}>
          {link ? "Create new link" : "Create link"}
        </button>
      </div>
    </Modal>
  );
}
