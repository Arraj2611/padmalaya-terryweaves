// Email templates for the enquiry form: one for the team inbox, one acknowledgement for the sender.
// Table-based HTML with inline styles so it renders in Gmail, Outlook and phones.
import { PRODUCTS, TOPICS } from "./site";

export const FROM = process.env.MAIL_FROM || "Padmalaya Terryweaves <website@padmalayaterryweaves.com>";
export const ROUTES = {
  order: process.env.ENQUIRIES_TO || "enquiries@padmalayaterryweaves.com",
  support: process.env.HELPDESK_TO || "helpdesk@padmalayaterryweaves.com",
};

export type Enquiry = {
  type: "order" | "support";
  name: string;
  company: string;
  phone: string;
  email: string;
  product: string;
  quantity: string;
  orderRef: string;
  topic: string;
  message: string;
};

const clean = (v: unknown, max: number) =>
  String(v ?? "").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max);
const oneLine = (v: unknown, max: number) => clean(v, max).replace(/\s+/g, " ");
const esc = (s: string) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
/** Message text as HTML, with a chip of the real colour before every hex. */
const rich = (s: string) =>
  esc(s).replace(/\n/g, "<br>").replace(/#[0-9A-F]{6}\b/gi, (h) => `<span style="display:inline-block;width:13px;height:13px;border:1px solid #C9CDDE;background:${h};vertical-align:-2px;margin:0 4px 0 2px">&nbsp;</span>${h}`);
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_RE = /^[+0-9 ()-]{8,20}$/;

export function parseEnquiry(b: Record<string, unknown>): Enquiry {
  return {
    type: b.type === "support" ? "support" : "order",
    name: oneLine(b.name, 100),
    company: oneLine(b.company, 120),
    phone: oneLine(b.phone, 20),
    email: oneLine(b.email, 160).toLowerCase(),
    product: (PRODUCTS as readonly string[]).includes(String(b.product)) ? String(b.product) : "",
    quantity: oneLine(b.quantity, 40),
    orderRef: oneLine(b.orderRef, 60),
    topic: (TOPICS as readonly string[]).includes(String(b.topic)) ? String(b.topic) : "",
    message: clean(b.message, 12000),
  };
}

const SITE_URL = "https://www.padmalayaterryweaves.com";
const PHONE = "+91 91850 45653";
const C = { indigo: "#26357A", deep: "#182253", gold: "#B8862B", zari: "#DDB866", cotton: "#F4F5F9", ink: "#1D2654", muted: "#5D648C", line: "#DCDFEA" };

export const waNumber = (p: string) => {
  const d = String(p).replace(/\D/g, "");
  return d.length === 10 ? "91" + d : d.length === 11 && d[0] === "0" ? "91" + d.slice(1) : d;
};

export function teamSubject(f: Enquiry, who: string) {
  return f.type === "order"
    ? `[Quote] ${f.product || "Enquiry"}${f.quantity ? ` · ${f.quantity} pcs` : ""} — ${who}`
    : `[Order support]${f.topic ? ` ${f.topic}` : ""}${f.orderRef ? ` · ${f.orderRef}` : ""} — ${who}`;
}

// The email your team receives: scannable summary plus one-tap Reply / Call / WhatsApp.
export function teamMail(f: Enquiry, isOrder: boolean, who: string) {
  const label = isOrder ? "NEW ORDER / QUOTE" : "EXISTING ORDER";
  const rows = ([
    ["Name", f.name], ["Company", f.company], ["Phone", f.phone], ["Email", f.email],
    isOrder ? ["Product", f.product] : ["Help with", f.topic],
    isOrder ? ["Quantity", f.quantity ? f.quantity + " pcs" : ""] : ["Order number", f.orderRef],
  ] as [string, string][]).filter(([, v]) => v);
  const rowHtml = rows.map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;font:13px/1.4 Arial,sans-serif;color:${C.muted};white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;font:15px/1.4 Arial,sans-serif;color:${C.ink};vertical-align:top">${esc(v)}</td></tr>`).join("");
  const btn = (href: string, text: string, solid: boolean) => `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;border:1px solid ${C.indigo};border-radius:2px;background:${solid ? C.indigo : "#ffffff"};color:${solid ? "#ffffff" : C.indigo};font:bold 14px/1 Arial,sans-serif;text-decoration:none">${text}</a>`;
  const tel = String(f.phone).replace(/[^+0-9]/g, "");
  const first = esc(f.name.split(" ")[0] || f.name);
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"></head>
<body style="margin:0;padding:0;background:${C.cotton}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cotton}"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:4px;overflow:hidden">
  <tr><td style="background:${isOrder ? C.indigo : C.deep};padding:18px 28px"><div style="font:bold 12px/1 Arial,sans-serif;letter-spacing:2px;color:${C.zari}">${label}</div><div style="font:400 21px/1.3 Georgia,'Times New Roman',serif;color:#ffffff;padding-top:8px">${esc(who)}</div><div style="font:13px/1.4 Arial,sans-serif;color:#C5CBE8;padding-top:6px">${isOrder ? "Sent a new order enquiry through the website." : "Wrote in through the website asking for help with an order."}</div></td></tr>
  <tr><td style="background:${C.gold};height:3px;line-height:3px;font-size:3px">&nbsp;</td></tr>
  <tr><td style="padding:22px 28px 6px"><table role="presentation" cellpadding="0" cellspacing="0">${rowHtml}</table></td></tr>
  <tr><td style="padding:10px 28px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cotton};border-left:3px solid ${C.gold}"><tr><td style="padding:14px 18px;font:15px/1.55 Arial,sans-serif;color:${C.ink}">${rich(f.message)}</td></tr></table></td></tr>
  <tr><td style="padding:20px 28px 4px;font:15px/1.5 Arial,sans-serif;color:${C.ink}"><b>Press Reply</b> to answer ${first}. Your reply goes straight to ${esc(f.email)}.</td></tr>
  <tr><td style="padding:12px 28px 8px">${btn("https://wa.me/" + waNumber(f.phone), "WhatsApp " + first, true)}${btn("tel:" + tel, "Call " + first, false)}</td></tr>
  <tr><td style="padding:10px 28px 22px;font:12px/1.5 Arial,sans-serif;color:${C.muted}">For your team only. ${first} has already been sent an automatic acknowledgement.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    label, who, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", f.message, "",
    `Press Reply to answer ${f.name.split(" ")[0] || f.name}; your reply goes to ${f.email}.`,
    `WhatsApp: https://wa.me/${waNumber(f.phone)}`,
  ].join("\n");
  return { html, text };
}

// The acknowledgement the customer receives.
export function customerMail(f: Enquiry, isOrder: boolean) {
  const first = esc(f.name.split(" ")[0] || f.name);
  const kind = isOrder ? "enquiry" : "message";
  const subject = isOrder ? "We've received your enquiry | Padmalaya Terryweaves" : "We've received your message | Padmalaya Terryweaves";
  const pre = isOrder ? "Our team will reply with price and lead time within one working day." : "Our team will look into your order and reply within one working day.";

  const rows = ([
    ["Enquiry", isOrder ? "New order / quote" : "Existing order"],
    ["Product", isOrder ? f.product : ""],
    ["Quantity", isOrder && f.quantity ? f.quantity + " pcs" : ""],
    ["Help with", isOrder ? "" : f.topic],
    ["Order number", isOrder ? "" : f.orderRef],
    ["Phone", f.phone],
    ["Email", f.email],
  ] as [string, string][]).filter(([, v]) => v);
  const rowHtml = rows.map(([k, v]) => `<tr><td style="padding:7px 16px 7px 0;font:13px/1.4 Arial,Helvetica,sans-serif;color:${C.muted};white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:7px 0;font:15px/1.4 Arial,Helvetica,sans-serif;color:${C.ink};vertical-align:top">${esc(v)}</td></tr>`).join("");

  const nextSteps = isOrder
    ? ["We review your requirement: product, size, weight and quantity.", "We reply with price and lead time, usually within one working day.", "Once you approve, we confirm design, colours and packing in writing."]
    : ["We look up your order using the details above.", "We reply with an update, usually within one working day.", "For anything urgent, call or message us on WhatsApp."];
  const stepsHtml = nextSteps.map((t, i) => `<tr><td width="30" valign="top" style="padding:6px 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="22" height="22" align="center" style="background:${C.indigo};border-radius:11px;font:12px/22px Arial,sans-serif;color:#ffffff">${i + 1}</td></tr></table></td><td style="padding:6px 0 6px 6px;font:15px/1.5 Arial,Helvetica,sans-serif;color:${C.ink}">${esc(t)}</td></tr>`).join("");

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.cotton}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.cotton}">${esc(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cotton}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:4px;overflow:hidden">
  <tr><td style="background:${C.indigo};padding:28px 32px 24px" align="left">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td valign="middle" style="padding-right:14px"><img src="${SITE_URL}/email/logo.png" width="54" height="43" alt="" style="display:block;border:0"></td>
      <td valign="middle"><div style="font:22px/1 Georgia,'Times New Roman',serif;letter-spacing:4px;color:#ffffff">PADMALAYA</div><div style="font:10px/1 Arial,sans-serif;letter-spacing:7px;color:${C.zari};padding-top:8px">TERRYWEAVES</div></td>
    </tr></table>
  </td></tr>
  <tr><td style="background:${C.gold};height:3px;line-height:3px;font-size:3px">&nbsp;</td></tr>
  <tr><td style="padding:36px 32px 8px">
    <h1 style="margin:0;font:400 26px/1.25 Georgia,'Times New Roman',serif;color:${C.indigo}">Thank you, ${first}.</h1>
    <p style="margin:14px 0 0;font:16px/1.6 Arial,Helvetica,sans-serif;color:${C.ink}">We've received your ${kind}. Our team will reply within one working day.</p>
  </td></tr>
  <tr><td style="padding:22px 32px 4px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cotton};border-left:3px solid ${C.gold}"><tr><td style="padding:16px 20px">
      <div style="font:bold 13px/1 Arial,sans-serif;letter-spacing:1px;color:${C.indigo};padding-bottom:8px">YOUR ${isOrder ? "ENQUIRY" : "MESSAGE"}</div>
      <table role="presentation" cellpadding="0" cellspacing="0">${rowHtml}</table>
      <div style="font:13px/1.4 Arial,sans-serif;color:${C.muted};padding:10px 0 4px">Details</div>
      <div style="font:15px/1.55 Arial,Helvetica,sans-serif;color:${C.ink}">${rich(f.message)}</div>
    </td></tr></table>
  </td></tr>
  <tr><td style="padding:26px 32px 4px">
    <div style="font:400 19px/1.3 Georgia,'Times New Roman',serif;color:${C.indigo};padding-bottom:6px">What happens next</div>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">${stepsHtml}</table>
  </td></tr>
  <tr><td style="padding:26px 32px 32px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line}"><tr><td style="padding-top:20px;font:14px/1.7 Arial,Helvetica,sans-serif;color:${C.ink}">
      <div style="font:400 17px/1.3 Georgia,'Times New Roman',serif;color:${C.indigo};padding-bottom:6px">Need to reach us sooner?</div>
      Call or WhatsApp: <a href="tel:+919185045653" style="color:${C.indigo};text-decoration:none;font-weight:bold">${PHONE}</a><br>
      New orders and quotes: <a href="mailto:${ROUTES.order}" style="color:${C.indigo};text-decoration:none">${ROUTES.order}</a><br>
      Help with an existing order: <a href="mailto:${ROUTES.support}" style="color:${C.indigo};text-decoration:none">${ROUTES.support}</a>
    </td></tr></table>
  </td></tr>
  <tr><td style="background:${C.deep};padding:22px 32px" align="left">
    <div style="font:13px/1.6 Arial,Helvetica,sans-serif;color:#C5CBE8">Padmalaya Terryweaves<br>149/150, MIDC, Akkalkot Road, Solapur, Maharashtra 413006<br><a href="${SITE_URL}" style="color:${C.zari};text-decoration:none">padmalayaterryweaves.com</a></div>
    <div style="font:12px/1.6 Arial,Helvetica,sans-serif;color:#959CC4;padding-top:14px;border-top:1px solid #2C3A78;margin-top:14px">This is an automated message. Please do not reply to this email. To add to your ${kind}, write to ${ROUTES.order}.</div>
  </td></tr>
</table>
</td></tr></table></body></html>`;

  const text = [
    `Thank you, ${f.name.split(" ")[0] || f.name}.`,
    `We've received your ${kind}. Our team will reply within one working day.`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    `Details: ${f.message}`,
    "",
    "What happens next:",
    ...nextSteps.map((t, i) => `${i + 1}. ${t}`),
    "",
    `Call or WhatsApp: ${PHONE}`,
    `New orders and quotes: ${ROUTES.order}`,
    `Help with an existing order: ${ROUTES.support}`,
    "",
    "Padmalaya Terryweaves",
    "149/150, MIDC, Akkalkot Road, Solapur, Maharashtra 413006",
    SITE_URL,
    "",
    `This is an automated message. Please do not reply to this email. To add to your ${kind}, write to ${ROUTES.order}.`,
  ].join("\n");

  return { subject, html, text };
}
