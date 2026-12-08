import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, getClient } from "../_client";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Webdav-Creds"));
    const { paths } = await req.json() as { paths: string[] };
    const client = await getClient(creds);
    for (const p of paths) {
      await client.deleteFile(p);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
