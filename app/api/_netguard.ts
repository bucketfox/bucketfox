// SSRF protection for the server-side proxies (SFTP, FTP, WebDAV).
//
// Those routes open connections to a host the visitor chooses. Without a guard, anyone
// could use a hosted BucketFox to reach the server's own network: localhost services,
// private LAN ranges, or the cloud metadata endpoint (169.254.169.254) that hands out
// credentials. This module refuses any address that is not on the public internet.
//
// Self-hosted and desktop installs often *want* to reach a NAS on the local network.
// Set BUCKETFOX_ALLOW_PRIVATE_HOSTS=true to turn the guard off (the Electron app does).

import { lookup } from "node:dns/promises";
import { lookup as lookupCb, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";

export class BlockedHostError extends Error {
  constructor(host: string) {
    super(
      `Connections to private or internal network addresses are blocked on this server (${host}). ` +
        "To reach hosts on your own network, use the BucketFox desktop app or self-host with BUCKETFOX_ALLOW_PRIVATE_HOSTS=true.",
    );
    this.name = "BlockedHostError";
  }
}

const blocked = new net.BlockList();
// IPv4: "this network", private, carrier-grade NAT, loopback, link-local (cloud metadata),
// IETF protocol assignments, documentation, benchmarking, multicast, reserved, broadcast.
for (const [addr, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(addr, prefix, "ipv4");
}
// IPv6: unspecified, loopback, discard, documentation, 6to4, unique-local, link-local,
// site-local, multicast. IPv4-mapped (::ffff:0:0/96) and NAT64 (64:ff9b::/96) addresses
// are NOT listed here: BlockList matches every IPv4 address against ::ffff:0:0/96.
// They are unpacked and checked as IPv4 in isBlockedAddress instead.
for (const [addr, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(addr, prefix, "ipv6");
}

function guardDisabled(): boolean {
  return process.env.BUCKETFOX_ALLOW_PRIVATE_HOSTS === "true";
}

/** Expands an IPv6 address to its 8 groups as numbers (handles "::" and a trailing IPv4). */
function ipv6Groups(ip: string): number[] | null {
  let s = ip.split("%")[0]!.toLowerCase();
  const v4 = s.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const p = v4[1]!.split(".").map(Number);
    s = s.slice(0, -v4[1]!.length) + `${((p[0]! << 8) | p[1]!).toString(16)}:${((p[2]! << 8) | p[3]!).toString(16)}`;
  }
  const [head, tail] = s.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined ? (tail ? tail.split(":") : []) : null;
  const groups = t === null ? h : [...h, ...Array(8 - h.length - t.length).fill("0"), ...t];
  if (groups.length !== 8) return null;
  return groups.map((g) => parseInt(g, 16));
}

/** IPv4 embedded in an IPv4-mapped (::ffff:a.b.c.d) or NAT64 (64:ff9b::a.b.c.d) address. */
function embeddedIpv4(ip: string): string | null {
  const g = ipv6Groups(ip);
  if (!g) return null;
  const mapped = g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff;
  const nat64 = g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0);
  if (!mapped && !nat64) return null;
  return [g[6]! >> 8, g[6]! & 255, g[7]! >> 8, g[7]! & 255].join(".");
}

/** True when `ip` (a literal address) is not a public internet address. */
export function isBlockedAddress(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return blocked.check(ip, "ipv4");
  if (family === 6) {
    const v4 = embeddedIpv4(ip);
    return v4 ? blocked.check(v4, "ipv4") : blocked.check(ip, "ipv6");
  }
  return true; // not an IP at all: refuse rather than guess
}

function checkAddresses(host: string, addrs: { address: string }[]): void {
  if (!addrs.length) throw new Error(`Could not resolve ${host}`);
  if (guardDisabled()) return;
  for (const a of addrs) if (isBlockedAddress(a.address)) throw new BlockedHostError(host);
}

/**
 * Resolves `host` and returns an address that is safe to connect to.
 * Connect to the returned IP (not the name) so DNS cannot change between check and use.
 */
export async function resolveSafeHost(rawHost: string): Promise<string> {
  const host = rawHost.trim().replace(/^\[|\]$/g, "");
  if (!host) throw new Error("Missing host");
  const addrs = net.isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true });
  checkAddresses(host, addrs);
  return addrs[0]!.address;
}

/** Parses and checks a URL for the HTTP-based proxies (WebDAV). */
export async function assertSafeUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid server URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Server URL must start with http:// or https://");
  if (url.username || url.password) throw new Error("Put the username and password in their own fields, not in the URL");
  await resolveSafeHost(url.hostname);
  return url;
}

// ---------- HTTP agents that re-check every connection (covers redirects and DNS changes) ----------

type LookupCallback = (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;

function safeLookup(hostname: string, options: { all?: boolean } & Record<string, unknown>, callback: LookupCallback): void {
  lookupCb(hostname, { ...options, all: true }, (err, addrs: LookupAddress[]) => {
    if (err) return callback(err, []);
    try {
      checkAddresses(hostname, addrs);
    } catch (e) {
      return callback(e as NodeJS.ErrnoException, []);
    }
    if (options.all) callback(null, addrs);
    else callback(null, addrs[0]!.address, addrs[0]!.family);
  });
}

type ConnOpts = { host?: string | null } & Record<string, unknown>;
type Oncreate = (err: Error | null, socket?: net.Socket) => void;

/**
 * Node skips DNS lookup for literal IPs, so a redirect to http://169.254.169.254/ would
 * bypass `lookup`. Checking the host in createConnection catches that case too.
 */
function guardConnection(opts: ConnOpts, oncreate: Oncreate): boolean {
  const host = String(opts.host ?? "").replace(/^\[|\]$/g, "");
  if (!guardDisabled() && net.isIP(host) && isBlockedAddress(host)) {
    oncreate(new BlockedHostError(host));
    return false;
  }
  return true;
}

class GuardedHttpAgent extends http.Agent {
  constructor() {
    super({ lookup: safeLookup } as http.AgentOptions);
  }
}
class GuardedHttpsAgent extends https.Agent {
  constructor() {
    super({ lookup: safeLookup } as https.AgentOptions);
  }
}

for (const Agent of [GuardedHttpAgent, GuardedHttpsAgent]) {
  const proto = Agent.prototype as unknown as { createConnection: (o: ConnOpts, cb: Oncreate) => net.Socket | undefined };
  const original = proto.createConnection;
  proto.createConnection = function (this: unknown, opts: ConnOpts, oncreate: Oncreate) {
    if (!guardConnection(opts, oncreate)) return undefined;
    return original.call(this, { ...opts, lookup: safeLookup }, oncreate);
  };
}

export const guardedHttpAgent = new GuardedHttpAgent();
export const guardedHttpsAgent = new GuardedHttpsAgent();
