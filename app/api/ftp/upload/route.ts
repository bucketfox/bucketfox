import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, withFtp } from "../_client";
import { Readable } from "stream";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const creds = parseCreds(formData.get("creds") as string | null);
    const path = formData.get("path") as string;
    const file = formData.get("file") as File;
    if (!file || !path) return NextResponse.json({ error: "Missing file or path" }, { status: 400 });
    const buffer = Buffer.from(await file.arrayBuffer());
    await withFtp(creds, async (client) => {
      await client.uploadFrom(Readable.from(buffer), path);
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
