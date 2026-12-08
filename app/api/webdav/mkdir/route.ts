import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, getClient } from "../_client";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Webdav-Creds"));
    const { path } = await req.json() as { path: string };
    const client = await getClient(creds);
    await client.createDirectory(path);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
