export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "—";
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB", "TB", "PB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`;
}

export function formatDate(d?: Date): string {
  if (!d) return "—";
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export type PreviewKind = "image" | "video" | "audio" | "pdf" | "text" | "none";

const EXT: Record<Exclude<PreviewKind, "none">, string[]> = {
  image: ["png", "jpg", "jpeg", "gif", "webp", "avif", "svg", "bmp", "ico"],
  video: ["mp4", "webm", "mov", "m4v", "ogv"],
  audio: ["mp3", "wav", "ogg", "oga", "flac", "m4a", "aac"],
  pdf: ["pdf"],
  text: [
    "txt", "md", "json", "csv", "tsv", "log", "xml", "yml", "yaml", "toml", "ini", "env",
    "js", "mjs", "cjs", "ts", "tsx", "jsx", "css", "scss", "html", "htm", "py", "go", "rs",
    "java", "kt", "rb", "php", "sh", "sql", "c", "h", "cpp", "cs", "swift", "dockerfile",
  ],
};

export function extensionOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(i + 1).toLowerCase() : name.toLowerCase();
}

export function previewKind(name: string): PreviewKind {
  const ext = extensionOf(name);
  for (const kind of Object.keys(EXT) as (keyof typeof EXT)[]) {
    if (EXT[kind].includes(ext)) return kind;
  }
  return "none";
}

export function fileIcon(name: string): string {
  switch (previewKind(name)) {
    case "image":
      return "🖼️";
    case "video":
      return "🎬";
    case "audio":
      return "🎵";
    case "pdf":
      return "📕";
    case "text":
      return "📄";
    default:
      return ["zip", "gz", "tar", "rar", "7z"].includes(extensionOf(name)) ? "🗜️" : "📦";
  }
}
