import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseCreds, withFtp, relativeKey } from "../_client";
import type { Client } from "basic-ftp";

async function listRecursive(client: Client, dirPath: string, basePath: string): Promise<string[]> {
  const entries = await client.list(dirPath);
  const keys: string[] = [];
  for (const e of entries) {
    const fullPath = `${dirPath.replace(/\/$/, "")}/${e.name}`;
    if (e.type === 2) {
      const sub = await listRecursive(client, fullPath, basePath);
      keys.push(...sub);
    } else {
      keys.push(relativeKey(basePath, fullPath));
    }
  }
  return keys;
}

export async function POST(req: NextRequest) {
  try {
    const creds = parseCreds(req.headers.get("X-Ftp-Creds"));
    const { path, basePath } = await req.json() as { path: string; basePath: string };
    const keys = await withFtp(creds, (client) => listRecursive(client, path, basePath));
    return NextResponse.json({ keys });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
