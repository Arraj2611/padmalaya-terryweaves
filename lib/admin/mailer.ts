import "server-only";
import { FROM } from "@/lib/mail";

/** Sends the sign-in link. Without a mail key, local development prints it to the server log instead. */
export async function sendSignInLink(to: string, link: string): Promise<"sent" | "logged" | "unavailable"> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (!process.env.VERCEL) {
      console.log(`\n[admin] sign-in link for ${to}:\n${link}\n`);
      return "logged";
    }
    console.error("RESEND_API_KEY is not set for this environment, so sign-in links can't be sent");
    return "unavailable";
  }
  const text = `Use this link to sign in to the Padmalaya Terryweaves admin. It works for 20 minutes.\n\n${link}\n\nIf you didn't ask for it, ignore this email: nobody can sign in without the link.`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1D2654">
<p>Use this button to sign in to the Padmalaya Terryweaves admin. It works for 20 minutes.</p>
<p><a href="${link}" style="display:inline-block;background:#26357A;color:#fff;text-decoration:none;padding:12px 20px;border-radius:6px">Sign in to the admin</a></p>
<p style="color:#5D648C;font-size:13px">If you didn't ask for it, ignore this email: nobody can sign in without the link.</p></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject: "Your sign-in link for the Padmalaya admin", html, text }),
  });
  if (!r.ok) {
    console.error("Sign-in mail failed", r.status, await r.text());
    return "unavailable";
  }
  return "sent";
}
