// POST /api/admin/media: a product photo, already resized in the browser to 160, 480 and 960 px wide WebP.
// Answers { base, w, h } for the product form to save.
import { adminOrError } from "@/lib/admin/auth";
import { putFile } from "@/lib/admin/store";

export const runtime = "nodejs";

const WIDTHS = [160, 480, 960] as const;
const MAX = 1_500_000; // per file; a 960 px WebP is usually under 200 KB

const isWebp = (b: Uint8Array) =>
  b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";

export async function POST(req: Request) {
  const who = await adminOrError(req);
  if (who instanceof Response) return who;
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Send the photo as a form upload." }, { status: 400 });
  }
  const w = Math.round(Number(form.get("w"))), h = Math.round(Number(form.get("h")));
  if (!(w > 0 && h > 0 && w <= 10000 && h <= 10000)) return Response.json({ error: "Missing photo size." }, { status: 400 });
  const files: [number, Uint8Array][] = [];
  for (const size of WIDTHS) {
    const f = form.get(`f${size}`);
    if (!(f instanceof File) || f.size > MAX) return Response.json({ error: `The ${size} px copy is missing or too large.` }, { status: 400 });
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (!isWebp(bytes)) return Response.json({ error: "Photos must be converted to WebP first." }, { status: 400 });
    files.push([size, bytes]);
  }
  const id = crypto.randomUUID();
  try {
    for (const [size, bytes] of files) await putFile(`media/catalogue/${id}/img-${size}.webp`, Buffer.from(bytes), "image/webp");
  } catch (err) {
    console.error("Photo upload failed", err);
    return Response.json({ error: "The photo couldn't be saved. Try again." }, { status: 502 });
  }
  return Response.json({ base: `/media/catalogue/${id}/img`, w, h });
}
