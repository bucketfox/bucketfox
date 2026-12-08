import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, getClient } from "../_client";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const creds = parseCreds(formData.get("creds") as string | null);
    const path = formData.get("path") as string;
    const file = formData.get("file") as File;
    if (!file || !path) return NextResponse.json({ error: "Missing file or path" }, { status: 400 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const client = await getClient(creds);
    await client.putFileContents(path, buffer, { overwrite: true });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
