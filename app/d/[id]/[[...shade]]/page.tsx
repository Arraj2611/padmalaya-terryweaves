// Short link to one design, in one shade: /d/peacock/crimson. WhatsApp, email and social apps read the picture card
// from here; a person who taps it goes straight on to the design in the catalogue.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ITEMS, fullName, imgSrc, type Item } from "@/lib/catalogue";
import { itemsOf } from "@/lib/catalogue-overrides";
import { getChapters } from "@/lib/catalogue-live";
import { cardPath, deepLinkSearch, shadeBySlug, sharePath, slug } from "@/lib/deeplink";
import Go from "./Go";

type Props = { params: Promise<{ id: string; shade?: string[] }> };
export const revalidate = 3600;

export function generateStaticParams() {
  return Object.values(ITEMS).flatMap((it) => [{ id: it.id, shade: [] as string[] }, ...(it.shades ?? []).map(([n]) => ({ id: it.id, shade: [slug(n)] }))]);
}

async function find({ params }: Props): Promise<{ it: Item; shade: string | null } | null> {
  const { id, shade } = await params;
  const it = itemsOf(await getChapters())[id];
  return it ? { it, shade: shadeBySlug(it, shade?.[0])?.[0] ?? null } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const f = await find(props);
  if (!f) return {};
  const { it, shade } = f;
  const title = `${fullName(it)}${shade ? ` in ${shade}` : ""} | Padmalaya Terryweaves`;
  // the cards are drawn from the built-in pictures; a design with a new photo from the admin shows that photo
  const ours = ITEMS[it.id]?.img === it.img && ITEMS[it.id]?.name === it.name;
  const image = ours ? { url: cardPath(it.id, shade), width: 800, height: 420, alt: it.alt } : { url: imgSrc(it.img, 960), width: it.w, height: it.h, alt: it.alt };
  return {
    title, description: it.desc, robots: { index: false }, alternates: { canonical: "/catalogue" },
    openGraph: { title, description: it.desc, url: sharePath(it.id, shade), siteName: "Padmalaya Terryweaves", locale: "en_IN", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description: it.desc, images: [image.url] },
  };
}

export default async function DesignLink(props: Props) {
  const f = await find(props);
  if (!f) notFound();
  return <Go href={`/catalogue${deepLinkSearch(f.it.id, f.shade)}`} name={fullName(f.it)} />;
}
