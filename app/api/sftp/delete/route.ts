import { NextRequest, NextResponse } from "next/server";
import { parseCreds, withSftp } from "../_client";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const creds = parseCreds(request.headers.get("X-Sftp-Creds"));
    const { paths } = await request.json() as { paths: string[] };

    await withSftp(creds, async (sftp) => {
      for (const p of paths) {
        try {
          // Try file delete first; fall back to rmdir for directories
          if (p.endsWith("/")) {
            await sftp.rmdir(p.replace(/\/$/, ""), true);
          } else {
            await sftp.delete(p);
          }
        } catch {
          // Try rmdir if delete failed (might be an empty dir)
          try { await sftp.rmdir(p, true); } catch {}
        }
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
