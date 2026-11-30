import { NextRequest, NextResponse } from "next/server";
import { parseCreds, withSftp } from "../_client";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const creds = parseCreds(request.headers.get("X-Sftp-Creds"));
    const { path } = await request.json() as { path: string };
    await withSftp(creds, (sftp) => sftp.mkdir(path.replace(/\/$/, ""), true));
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "mkdir failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
