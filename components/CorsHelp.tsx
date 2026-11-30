"use client";

import { useEffect, useState } from "react";

function rules(origin: string) {
  const origins = Array.from(new Set([origin, "http://localhost:3000"]));
  return [
    {
      AllowedHeaders: ["*"],
      AllowedMethods: ["GET", "PUT", "POST", "DELETE", "HEAD"],
      AllowedOrigins: origins,
      ExposeHeaders: ["ETag", "x-amz-version-id", "Content-Range", "Content-Length"],
      MaxAgeSeconds: 3000,
    },
  ];
}

export function CorsHelp({ bucket }: { bucket: string }) {
  const [origin, setOrigin] = useState("https://bucketfox.dev");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => setOrigin(window.location.origin), []);

  const consoleJson = JSON.stringify(rules(origin), null, 2);
  const cli = `aws s3api put-bucket-cors --bucket ${bucket || "YOUR_BUCKET"} --cors-configuration '${JSON.stringify({ CORSRules: rules(origin) })}'`;

  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {}
  }

  return (
    <div className="cors">
      <p>
        Browsers can only talk to a bucket that allows it. Add this <strong>CORS rule</strong> to your bucket once:
        AWS console → S3 → your bucket → <em>Permissions</em> → <em>Cross-origin resource sharing (CORS)</em> → Edit.
      </p>
      <div className="code-head">
        <span>Console (JSON)</span>
        <button type="button" className="btn small" onClick={() => copy("json", consoleJson)}>
          {copied === "json" ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="code">{consoleJson}</pre>
      <div className="code-head">
        <span>Or with the AWS CLI</span>
        <button type="button" className="btn small" onClick={() => copy("cli", cli)}>
          {copied === "cli" ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="code">{cli}</pre>
    </div>
  );
}
