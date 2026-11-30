import { NextRequest, NextResponse } from "next/server";
import { parseCreds, withSftp } from "../_client";
import path from "path";
import { Readable } from "stream";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const credsB64 = formData.get("creds") as string | null;
    const filePath = formData.get("path") as string | null;
    const file = formData.get("file") as File | null;

    if (!credsB64 || !filePath || !file) {
      return NextResponse.json({ error: "Missing creds, path or file" }, { status: 400 });
    }

    const creds = JSON.parse(Buffer.from(credsB64, "base64").toString("utf8"));
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Ensure parent directory exists
    const dir = path.posix.dirname(filePath);
    await withSftp(creds, async (sftp) => {
      try { await sftp.mkdir(dir, true); } catch {}
      const readable = Readable.from(buffer);
      await sftp.put(readable, filePath);
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
