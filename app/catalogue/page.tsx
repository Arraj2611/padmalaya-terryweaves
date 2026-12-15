import type { Metadata } from "next";
import CatalogueHero from "@/components/catalogue/CatalogueHero";
import CatalogueProvider from "@/components/catalogue/CatalogueProvider";
import ChapterNav from "@/components/catalogue/ChapterNav";
import Chapter from "@/components/catalogue/Chapter";
import CloseSection from "@/components/catalogue/CloseSection";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Loupe from "@/components/Loupe";
import OffscreenPause from "@/components/OffscreenPause";
import { imgSrc, type Chapter as ChapterData } from "@/lib/catalogue";
import { getChapters } from "@/lib/catalogue-live";
import { SITE } from "@/lib/site";
import "./catalogue.css";

const DESCRIPTION =
  "The Sample Room: every terry towel design, napkin style, napkin bouquet, bath robe and mat, and Jacquard and Patta chaddar from Padmalaya Terryweaves, Solapur, with their shades and sizes.";

export const metadata: Metadata = {
  title: "Catalogue | Padmalaya Terryweaves: Terry Towels, Napkins, Napkin Bouquets, Bath Linen, Jacquard and Patta Chaddars",
  description: DESCRIPTION,
  alternates: { canonical: "/catalogue" },
  openGraph: {
    title: "The Sample Room | Padmalaya Terryweaves catalogue",
    description: DESCRIPTION,
    url: "/catalogue",
    siteName: "Padmalaya Terryweaves",
    locale: "en_IN",
    type: "website",
  },
};

// Built at deploy time and rebuilt when the admin saves a product change (revalidatePath), or hourly at most.
export const revalidate = 3600;

const itemList = (CHAPTERS: readonly ChapterData[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Padmalaya Terryweaves catalogue",
  itemListElement: CHAPTERS.flatMap((c) => c.items).map((it, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: `${it.name} (${CHAPTERS.find((c) => c.id === it.kind)!.title})`,
    url: `${SITE.url}/catalogue?d=${it.id}`,
    image: `${SITE.url}${imgSrc(it.img, 960)}`,
  })),
});

export default async function CataloguePage() {
  const CHAPTERS = await getChapters();
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <CatalogueProvider chapters={CHAPTERS}>
        <main id="main" className="cat">
          <CatalogueHero chapters={CHAPTERS} />
          {CHAPTERS.map((c) => (
            <Chapter key={c.id} c={c} />
          ))}
          <CloseSection />
        </main>
        <ChapterNav />
      </CatalogueProvider>
      <Footer />
      <Loupe />
      <OffscreenPause />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList(CHAPTERS)).replace(/</g, "\\u003c") }} />
    </>
  );
}
