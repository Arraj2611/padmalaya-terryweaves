// First gate for the admin area: no valid session cookie, no admin page or admin API.
// Each page, action and route checks again on the server (lib/admin/auth.ts); this only stops the obvious cases early.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/admin/session";

const OPEN = ["/admin/login", "/admin/auth"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const res = await gate(req, pathname);
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

async function gate(req: NextRequest, pathname: string) {
  if (OPEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  const ok = await verifyToken(req.cookies.get(SESSION_COOKIE)?.value, "session");
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api/")) return new NextResponse("Not signed in", { status: 401 });
  return NextResponse.redirect(new URL("/admin/login", req.url));
}

export const config = { matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"] };
