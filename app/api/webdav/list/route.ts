import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, getClient, joinPath } from "../_client";
import type { FileStat } from "webdav";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Webdav-Creds"));
    const { path } = await req.json() as { path: string };
    const client = await getClient(creds);
    const fullPath = joinPath(creds.basePath || "/", path);
    const contents = await client.getDirectoryContents(fullPath) as FileStat[];
    return NextResponse.json({
      entries: contents.map(e => ({
        name: e.basename,
        type: e.type === "directory" ? "d" : "f",
        size: e.size ?? 0,
        modified: e.lastmod,
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
