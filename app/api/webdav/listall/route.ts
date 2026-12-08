import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, getClient, relativeKey } from "../_client";
import type { FileStat } from "webdav";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Webdav-Creds"));
    const { path, basePath } = await req.json() as { path: string; basePath: string };
    const client = await getClient(creds);
    const contents = await client.getDirectoryContents(path, { deep: true }) as FileStat[];
    const keys = contents
      .filter(e => e.type === "file")
      .map(e => relativeKey(basePath, e.filename));
    return NextResponse.json({ keys });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
