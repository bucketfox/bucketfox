import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, withFtp } from "../_client";
import { FileType } from "basic-ftp";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Ftp-Creds"));
    const { paths } = await req.json() as { paths: string[] };
    await withFtp(creds, async (client) => {
      for (const p of paths) {
        const list = await client.list(p).catch(() => null);
        if (list === null) {
          // It's a file or doesn't exist
          await client.remove(p).catch(() => {});
        } else {
          await client.removeDir(p);
        }
      }
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
