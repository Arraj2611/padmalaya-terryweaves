// POST /api/slip: a buyer tapped "Send on WhatsApp" in the catalogue. Saves what they picked to the lead tracker.
// It always answers the same way: the page doesn't wait for it, and it tells a caller nothing about our leads.
import { NextResponse, after } from "next/server";
import { recordSlip } from "@/lib/admin/leads";
import { getChapters } from "@/lib/catalogue-live";
import { itemsOf } from "@/lib/catalogue-overrides";
import { REF_RE, describeLine, enquiryProduct, parseSlip } from "@/lib/slip";

export const runtime = "nodejs";

const seen = new Map<string, { n: number; t: number }>(); // per server instance: enough to stop a stuck button or a simple script
function tooMany(ip: string, now = Date.now()) {
  if (seen.size > 5000) seen.clear();
  const s = seen.get(ip);
  if (!s || now - s.t > 600_000) {
    seen.set(ip, { n: 1, t: now });
    return false;
  }
  return ++s.n > 20;
}
const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export async function POST(req: Request) {
  const done = new NextResponse(null, { status: 204 });
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (!origin || new URL(origin).host !== host || tooMany((req.headers.get("x-forwarded-for") ?? "").split(",")[0])) return done;
    const raw = await req.text();
    if (raw.length > 20_000) return done;
    const b = JSON.parse(raw) as Record<string, unknown> | null;
    const ref = line(b?.ref, 12);
    if (!b || !REF_RE.test(ref) || !Array.isArray(b.slip)) return done;
    after(async () => {
      try {
        const items = itemsOf(await getChapters()), lines = parseSlip(JSON.stringify(b.slip), items);
        if (!lines.length) return;
        await recordSlip({
          ref, name: line(b.name, 100), phone: line(b.phone, 20), products: enquiryProduct(lines, items),
          text: lines.map((l, i) => `${i + 1}. ${describeLine(l, items)}`).join("\n"),
        });
      } catch (err) {
        console.error("WhatsApp slip not recorded", err);
      }
    });
  } catch {
    /* not a slip */
  }
  return done;
}
