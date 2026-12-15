// POST /api/enquiry
// Sends the website enquiry to the right Zoho inbox via Resend, and an acknowledgement to the sender.
// Env vars (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY   required in production
//   MAIL_FROM, ENQUIRIES_TO, HELPDESK_TO   optional overrides
import { NextResponse } from "next/server";
import { recordEnquiry } from "@/lib/admin/leads";
import { getChapters } from "@/lib/catalogue-live";
import { itemsOf } from "@/lib/catalogue-overrides";
import { EMAIL_RE, FROM, PHONE_RE, ROUTES, customerMail, parseEnquiry, slipHtml, teamMail, teamSubject } from "@/lib/mail";
import { parseSlip } from "@/lib/slip";

export const runtime = "nodejs";

async function send(payload: Record<string, unknown>) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return r.json();
}

/** The picture list for a sample slip. The written list is always in the message too, so a problem here only loses the pictures. */
async function pictures(slip: unknown): Promise<string> {
  if (!Array.isArray(slip) || !slip.length) return "";
  try {
    const items = itemsOf(await getChapters());
    return slipHtml(parseSlip(JSON.stringify(slip.slice(0, 40)), items), items);
  } catch (err) {
    console.error("Slip pictures failed", err);
    return "";
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown> = {};
  try {
    const j = await req.json();
    if (j && typeof j === "object") b = j as Record<string, unknown>;
  } catch {
    b = {};
  }

  // Spam traps: hidden field filled, or submitted faster than a person could type.
  if (b.website || (b.startedAt && Date.now() - Number(b.startedAt) < 3000)) {
    return NextResponse.json({ ok: true });
  }

  const f = parseEnquiry(b);
  if (!f.name || !f.message) return NextResponse.json({ error: "Please add your name and the details." }, { status: 400 });
  if (!EMAIL_RE.test(f.email)) return NextResponse.json({ error: "That email address doesn't look right." }, { status: 400 });
  if (!PHONE_RE.test(f.phone)) return NextResponse.json({ error: "That phone number doesn't look right." }, { status: 400 });

  // Quote requests also land in the admin's lead tracker (a failure there never blocks the email).
  if (f.type === "order") {
    await recordEnquiry({
      name: f.name, company: f.company, email: f.email, phone: f.phone, product: f.product, type: f.type,
      message: [f.quantity && `Quantity: ${f.quantity}`, f.message].filter(Boolean).join("\n"),
    });
  }

  // Only production sends mail. Preview and local builds answer as a dry run so the form can be tried safely,
  // even if the mail key is shared with previews (the admin's sign-in links use it there).
  if (!process.env.RESEND_API_KEY || (process.env.VERCEL_ENV !== "production" && process.env.VERCEL_ENV)) {
    if (process.env.VERCEL_ENV !== "production") return NextResponse.json({ ok: true, preview: true });
    console.error("RESEND_API_KEY is not set");
    return NextResponse.json({ error: "The enquiry form isn't configured yet." }, { status: 500 });
  }

  const isOrder = f.type === "order";
  const to = ROUTES[f.type];
  const slip = isOrder ? await pictures(b.slip) : "";
  const who = f.company ? `${f.name} (${f.company})` : f.name;

  try {
    const m = teamMail(f, isOrder, who, slip);
    await send({ from: FROM, to: [to], reply_to: f.email, subject: teamSubject(f, who), html: m.html, text: m.text });
  } catch (err) {
    console.error("Team email failed", err);
    return NextResponse.json({ error: "We couldn't send your enquiry just now." }, { status: 502 });
  }

  // Acknowledgement to the customer. Failure here shouldn't fail the enquiry.
  try {
    const mail = customerMail(f, isOrder, slip);
    await send({ from: FROM, to: [f.email], reply_to: to, subject: mail.subject, html: mail.html, text: mail.text });
  } catch (err) {
    console.error("Customer copy failed", err);
  }

  return NextResponse.json({ ok: true });
}
