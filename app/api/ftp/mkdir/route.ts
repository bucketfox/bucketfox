import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, withFtp } from "../_client";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Ftp-Creds"));
    const { path } = await req.json() as { path: string };
    await withFtp(creds, async (client) => {
      await client.ensureDir(path);
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
