import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "BucketFox — Multi-Cloud Storage Browser";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "linear-gradient(135deg, #0d1117 0%, #161b22 50%, #0d1117 100%)",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          position: "relative",
        }}
      >
        {/* Background glow */}
        <div
          style={{
            position: "absolute",
            width: 600,
            height: 600,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(15,118,110,0.15) 0%, transparent 70%)",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
          }}
        />

        {/* Provider pills row */}
        <div style={{ display: "flex", gap: 12, marginBottom: 40 }}>
          {[
            { label: "AWS S3", color: "#FF9900" },
            { label: "Azure", color: "#0078D4" },
            { label: "GCP", color: "#34A853" },
            { label: "SFTP", color: "#6B4FA0" },
            { label: "WebDAV", color: "#0082C9" },
            { label: "FTP", color: "#E65100" },
          ].map(({ label, color }) => (
            <div
              key={label}
              style={{
                background: `${color}22`,
                border: `1px solid ${color}44`,
                color,
                borderRadius: 999,
                padding: "6px 16px",
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 24 }}>
          <span style={{ fontSize: 72 }}>🦊</span>
          <span style={{ fontSize: 64, fontWeight: 800, color: "#e6edf3", letterSpacing: "-2px" }}>
            BucketFox
          </span>
        </div>

        {/* Tagline */}
        <div
          style={{
            fontSize: 28,
            color: "#8b949e",
            fontWeight: 400,
            textAlign: "center",
            maxWidth: 700,
          }}
        >
          One browser. Every cloud.
        </div>

        {/* Bottom tag */}
        <div
          style={{
            position: "absolute",
            bottom: 40,
            display: "flex",
            gap: 32,
            color: "#6e7681",
            fontSize: 18,
          }}
        >
          <span>🔒 Zero backend for cloud</span>
          <span>·</span>
          <span>⚡ Free &amp; open source</span>
          <span>·</span>
          <span>🖥️ Desktop app available</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
