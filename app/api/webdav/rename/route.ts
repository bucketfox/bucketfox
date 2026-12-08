import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, getClient } from "../_client";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Webdav-Creds"));
    const { from, to } = await req.json() as { from: string; to: string };
    const client = await getClient(creds);
    await client.moveFile(from, to);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
