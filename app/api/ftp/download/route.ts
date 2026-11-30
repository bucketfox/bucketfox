import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, withFtp } from "../_client";
import { PassThrough } from "stream";

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Ftp-Creds"));
    const { path } = await req.json() as { path: string };
    const bytes = await withFtp(creds, async (client) => {
      const pass = new PassThrough();
      const chunks: Buffer[] = [];
      const done = new Promise<void>((resolve, reject) => {
        pass.on("data", (c: Buffer) => chunks.push(c));
        pass.on("end", resolve);
        pass.on("error", reject);
      });
      await client.downloadTo(pass, path);
      await done;
      return Buffer.concat(chunks);
    });
    return new NextResponse(new Uint8Array(bytes), {
      headers: { "Content-Type": "application/octet-stream" },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
