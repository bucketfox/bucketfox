import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, getClient } from "../_client";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Webdav-Creds"));
    const { path } = await req.json() as { path: string };
    const client = await getClient(creds);
    const bytes = await client.getFileContents(path) as Buffer;
    return new NextResponse(new Uint8Array(bytes), {
      headers: { "Content-Type": "application/octet-stream" },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
