// GET /media/catalogue/<id>/img-<160|480|960>.webp
// Product photos added in the admin. They sit in the private store next to the lead data, so this route serves only
// the media/catalogue/ folder, only WebP, and nothing else from the store.
import { getFile } from "@/lib/admin/store";

export const runtime = "nodejs";

const OK = /^catalogue\/[a-z0-9-]{8,40}\/img-(160|480|960)\.webp$/;

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = (await params).path.join("/");
  if (!OK.test(rel)) return new Response("Not found", { status: 404 });
  const f = await getFile(`media/${rel}`);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(f.stream as BodyInit, {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      // Every upload gets a new folder, so a path's bytes never change.
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      ETag: f.etag,
    },
  });
}
