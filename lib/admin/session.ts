// Signed tokens for the admin area: the sign-in link and the session cookie.
// HMAC-SHA256 with SESSION_SECRET through Web Crypto, so the same code runs in proxy.ts and in route handlers.

export const SESSION_COOKIE = "pt_admin";
export const SESSION_DAYS = 30;
export const LINK_MINUTES = 20;

type Kind = "session" | "link";
export type TokenPayload = { k: Kind; e: string; x: number; n?: string };

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

export function sessionSecret(): string | null {
  const s = process.env.SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

async function key(secret: string) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signToken(p: TokenPayload, secret = sessionSecret()): Promise<string> {
  if (!secret) throw new Error("SESSION_SECRET is not set (32+ characters)");
  const body = b64url(enc.encode(JSON.stringify(p)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(secret), enc.encode(body)));
  return `${body}.${b64url(sig)}`;
}

/** Returns the payload when the signature, kind and expiry all check out; otherwise null. Never throws. */
export async function verifyToken(token: string | undefined | null, kind: Kind, secret = sessionSecret()): Promise<TokenPayload | null> {
  if (!token || !secret || token.length > 2000) return null;
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(secret), fromB64url(sig) as BufferSource, enc.encode(body));
    if (!ok) return null;
    const p = JSON.parse(new TextDecoder().decode(fromB64url(body))) as TokenPayload;
    if (p.k !== kind || typeof p.e !== "string" || typeof p.x !== "number" || p.x < Date.now()) return null;
    return p;
  } catch {
    return null;
  }
}

/** The addresses allowed into the admin area, from ADMIN_EMAILS (comma or space separated). */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes("@"));
}
export const isAdminEmail = (email: string) => adminEmails().includes(email.trim().toLowerCase());
