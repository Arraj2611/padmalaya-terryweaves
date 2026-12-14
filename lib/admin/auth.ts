import "server-only";
// Every admin page, server action and API route calls one of these. proxy.ts also guards the paths,
// but it is only a first gate: the check here is the one that counts.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_DAYS, isAdminEmail, signToken, verifyToken } from "./session";

export type Admin = { email: string };

export async function getAdmin(): Promise<Admin | null> {
  const jar = await cookies();
  const p = await verifyToken(jar.get(SESSION_COOKIE)?.value, "session");
  if (!p || !isAdminEmail(p.e)) return null; // removing an address from ADMIN_EMAILS signs it out at once
  return { email: p.e };
}

/** For pages and server actions: sends anyone not signed in to the sign-in page. */
export async function requireAdmin(): Promise<Admin> {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  return a;
}

/** For route handlers: a 401/403 response to return, or the admin. Also refuses cross-site writes. */
export async function adminOrError(req: Request): Promise<Admin | Response> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) return new Response("Forbidden", { status: 403 });
  }
  const a = await getAdmin();
  return a ?? new Response("Not signed in", { status: 401 });
}

export async function startSession(email: string) {
  const token = await signToken({ k: "session", e: email.toLowerCase(), x: Date.now() + SESSION_DAYS * 864e5 });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
