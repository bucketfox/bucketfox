import { NextRequest, NextResponse } from "next/server";
import { parseCreds, withSftp } from "../_client";
import SftpClient from "ssh2-sftp-client";

export const runtime = "nodejs";

async function listAllRecursive(sftp: SftpClient, dirPath: string, basePath: string): Promise<string[]> {
  const items = await sftp.list(dirPath);
  const keys: string[] = [];
  const base = basePath.replace(/\/$/, "");

  for (const item of items) {
    if (item.name === "." || item.name === "..") continue;
    const fullPath = `${dirPath.replace(/\/$/, "")}/${item.name}`;
    if (item.type === "d") {
      keys.push(fullPath.slice(base.length + 1) + "/");
      const sub = await listAllRecursive(sftp, fullPath, basePath);
      keys.push(...sub);
    } else {
      keys.push(fullPath.slice(base.length + 1));
    }
  }
  return keys;
}

export async function POST(request: NextRequest) {
  try {
    const creds = parseCreds(request.headers.get("X-Sftp-Creds"));
    const { path, basePath } = await request.json() as { path: string; basePath: string };
    const keys = await withSftp(creds, (sftp) => listAllRecursive(sftp, path, basePath));
    return NextResponse.json({ keys });
  } catch (err) {
    const message = err instanceof Error ? err.message : "listall failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
