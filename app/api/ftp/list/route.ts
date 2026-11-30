import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, withFtp, joinPath } from "../_client";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Ftp-Creds"));
    const { path } = await req.json() as { path: string };
    const fullPath = joinPath(creds.basePath || "/", path);
    const entries = await withFtp(creds, async (client) => {
      return client.list(fullPath);
    });
    return NextResponse.json({
      entries: entries.map(e => ({
        name: e.name,
        type: e.type === 2 ? "d" : "f",
        size: e.size ?? 0,
        modified: e.modifiedAt?.toISOString(),
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
