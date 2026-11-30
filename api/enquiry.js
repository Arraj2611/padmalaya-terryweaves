// Vercel serverless function: POST /api/enquiry
// Sends the website enquiry to the right Zoho inbox via Resend, and a copy to the customer.
// Env vars (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY   required
//   MAIL_FROM        optional, default "Padmalaya Terryweaves <website@padmalayaterryweaves.com>"
//   ENQUIRIES_TO     optional, default enquiries@padmalayaterryweaves.com
//   HELPDESK_TO      optional, default helpdesk@padmalayaterryweaves.com

const FROM = process.env.MAIL_FROM || "Padmalaya Terryweaves <website@padmalayaterryweaves.com>";
const ROUTES = {
  order: process.env.ENQUIRIES_TO || "enquiries@padmalayaterryweaves.com",
  support: process.env.HELPDESK_TO || "helpdesk@padmalayaterryweaves.com",
};
const PRODUCTS = ["Jacquard chaddars", "Terry towels", "Patta chaddars", "More than one"];

const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max);
const oneLine = (v, max) => clean(v, max).replace(/\s+/g, " ");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+0-9 ()-]{8,20}$/;

async function send(payload) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return r.json();
}

function table(rows) {
  return `<table cellpadding="6" style="border-collapse:collapse;font:14px/1.5 Arial,sans-serif;color:#1D2140">${rows
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="color:#596080;vertical-align:top;white-space:nowrap">${esc(k)}</td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>`;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  if (!process.env.RESEND_API_KEY) {
    console.error("RESEND_API_KEY is not set");
    return res.status(500).json({ error: "The enquiry form isn't configured yet." });
  }

  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};

  // Spam traps: hidden field filled, or submitted faster than a person could type.
  if (b.website || (b.startedAt && Date.now() - Number(b.startedAt) < 3000)) {
    return res.status(200).json({ ok: true });
  }

  const f = {
    type: b.type === "support" ? "support" : "order",
    name: oneLine(b.name, 100),
    company: oneLine(b.company, 120),
    phone: oneLine(b.phone, 20),
    email: oneLine(b.email, 160).toLowerCase(),
    product: PRODUCTS.includes(b.product) ? b.product : "",
    quantity: oneLine(b.quantity, 40),
    orderRef: oneLine(b.orderRef, 60),
    message: clean(b.message, 3000),
  };

  if (!f.name || !f.message) return res.status(400).json({ error: "Please add your name and the details." });
  if (!EMAIL_RE.test(f.email)) return res.status(400).json({ error: "That email address doesn't look right." });
  if (!PHONE_RE.test(f.phone)) return res.status(400).json({ error: "That phone number doesn't look right." });

  const isOrder = f.type === "order";
  const to = ROUTES[f.type];
  const who = f.company ? `${f.name} (${f.company})` : f.name;
  const subject = isOrder
    ? `[Quote] ${f.product || "Enquiry"}${f.quantity ? ` · ${f.quantity} pcs` : ""} — ${who}`
    : `[Order support]${f.orderRef ? ` ${f.orderRef}` : ""} — ${who}`;

  const rows = [
    ["Type", isOrder ? "New order / quote" : "Existing order support"],
    ["Name", f.name], ["Company", f.company], ["Phone", f.phone], ["Email", f.email],
    ["Product", isOrder ? f.product : ""], ["Quantity", isOrder ? f.quantity : ""],
    ["Order ref", isOrder ? "" : f.orderRef], ["Details", f.message],
  ];

  try {
    await send({
      from: FROM,
      to: [to],
      reply_to: f.email,
      subject,
      html: `<p style="font:14px Arial,sans-serif">New website enquiry. Reply to this email to answer the customer directly.</p>${table(rows)}`,
      text: rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n"),
    });
  } catch (err) {
    console.error("Team email failed", err);
    return res.status(502).json({ error: "We couldn't send your enquiry just now." });
  }

  // Copy to the customer. Failure here shouldn't fail the enquiry.
  try {
    await send({
      from: FROM,
      to: [f.email],
      reply_to: to,
      subject: "We've received your enquiry — Padmalaya Terryweaves",
      html: `<div style="font:15px/1.6 Arial,sans-serif;color:#1D2140"><p>Dear ${esc(f.name)},</p><p>Thank you for contacting Padmalaya Terryweaves. Our team has your ${isOrder ? "enquiry" : "message"} and will reply within one working day.</p>${table(rows.slice(4))}<p style="margin-top:18px">Padmalaya Terryweaves<br>149/150, MIDC, Akkalkot Road, Solapur, Maharashtra 413006<br><a href="https://padmalayaterryweaves.com">padmalayaterryweaves.com</a></p></div>`,
      text: `Dear ${f.name},\n\nThank you for contacting Padmalaya Terryweaves. Our team has your ${isOrder ? "enquiry" : "message"} and will reply within one working day.\n\nPadmalaya Terryweaves\n149/150, MIDC, Akkalkot Road, Solapur, Maharashtra 413006`,
    });
  } catch (err) {
    console.error("Customer copy failed", err);
  }

  return res.status(200).json({ ok: true });
};
