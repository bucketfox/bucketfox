import { NextRequest, NextResponse } from "next/server";
import { parseCreds, withSftp } from "../_client";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const creds = parseCreds(request.headers.get("X-Sftp-Creds"));
    const { path } = await request.json() as { path: string };
    const entries = await withSftp(creds, (sftp) => sftp.list(path));
    return NextResponse.json({
      entries: entries.map((e) => ({
        name: e.name,
        type: e.type,
        size: e.size,
        modifyTime: e.modifyTime ? Math.floor(e.modifyTime / 1000) : null,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "SFTP error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
