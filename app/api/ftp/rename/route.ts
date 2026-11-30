import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, withFtp } from "../_client";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Ftp-Creds"));
    const { from, to } = await req.json() as { from: string; to: string };
    await withFtp(creds, async (client) => {
      await client.rename(from, to);
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
