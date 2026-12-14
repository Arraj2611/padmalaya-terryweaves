// The catalogue's designs as an Excel sheet, hidden ones included, for price lists and stock checks.
import { adminOrError } from "@/lib/admin/auth";
import { adminCatalogue } from "@/lib/admin/catalogue-admin";
import { imgSrc } from "@/lib/catalogue";
import { SITE } from "@/lib/site";
import { todayIST } from "@/lib/admin/leads-model";
import { xlsx, xlsxResponse, type Cell } from "@/lib/admin/xlsx";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const me = await adminOrError(req);
  if (me instanceof Response) return me;
  const { chapters } = await adminCatalogue();
  const rows: Cell[][] = [
    ["Chapter", "Position", "Design", "Code", "Tag", "Description", "Enquiry product", "Sizes", "Shades", "On the site?", "Changed here", "Photo"],
    ...chapters.flatMap(({ chapter, entries }) =>
      entries.map((e) => [
        chapter.title, e.order, e.item.name, e.item.id, e.item.pile, e.item.desc, e.item.product,
        e.item.sizesText ?? (e.item.sizes ?? []).map((s) => s.code).join(", "),
        (e.item.shades ?? []).map(([n]) => n).join(", "),
        e.hidden ? "Hidden" : "Shown", e.added ? "Added" : e.changed ? "Edited" : "",
        new URL(imgSrc(e.item.img, 960), SITE.url).toString(),
      ]),
    ),
  ];
  return xlsxResponse(xlsx([{ name: "Products", rows, widths: [20, 9, 26, 22, 24, 60, 18, 26, 30, 10, 12, 50] }]), `padmalaya-products-${todayIST()}.xlsx`);
}
