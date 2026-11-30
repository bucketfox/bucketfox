import { NextRequest, NextResponse } from "next/server";
import { parseCreds, withSftp } from "../_client";
import path from "path";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const creds = parseCreds(request.headers.get("X-Sftp-Creds"));
    const { path: filePath, maxBytes } = await request.json() as { path: string; maxBytes?: number };

    const bytes = await withSftp(creds, async (sftp) => {
      const chunks: Buffer[] = [];
      let total = 0;
      const limit = maxBytes ?? Infinity;

      return new Promise<Buffer>((resolve, reject) => {
        const stream = sftp.createReadStream(filePath);
        stream.on("data", (chunk: Buffer) => {
          if (total < limit) {
            const remaining = limit - total;
            chunks.push(chunk.slice(0, remaining));
            total += chunk.length;
            if (total >= limit) stream.destroy();
          }
        });
        stream.on("end", () => resolve(Buffer.concat(chunks)));
        stream.on("close", () => resolve(Buffer.concat(chunks)));
        stream.on("error", reject);
      });
    });

    const filename = path.posix.basename(filePath);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Content-Length": String(bytes.length),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Download failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
