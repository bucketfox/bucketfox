import { NextRequest, NextResponse } from "next/server";
import { parseCreds, withSftp } from "../_client";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const creds = parseCreds(request.headers.get("X-Sftp-Creds"));
    const { from, to } = await request.json() as { from: string; to: string };
    await withSftp(creds, (sftp) => sftp.rename(from, to));
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Rename failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
