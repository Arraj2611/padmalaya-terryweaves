import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const display = localFont({
  src: "./fonts/marcellus-400.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  variable: "--font-display",
  adjustFontFallback: "Times New Roman",
  fallback: ["Iowan Old Style", "Georgia", "serif"],
});

const body = localFont({
  src: [
    { path: "./fonts/jost-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/jost-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/jost-400-italic.woff2", weight: "400", style: "italic" },
  ],
  display: "swap",
  variable: "--font-body",
  fallback: ["Avenir Next", "Segoe UI", "system-ui", "sans-serif"],
});

const deva = localFont({
  src: "./fonts/tiro-marathi-400.woff2",
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-deva",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+25CC, U+A8E0-A8FF" }],
  fallback: ["Kohinoor Devanagari", "Mangal", "serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.padmalayaterryweaves.com"),
  title: "Padmalaya Terryweaves, Solapur | Jacquard Chaddars, Terry Towels, Patta Chaddars",
  description:
    "Manufacturers and traders of Jacquard chaddars, terry towels and patta chaddars, woven at our mill in MIDC, Solapur.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Padmalaya Terryweaves, Solapur",
    description: "Manufacturers and traders of Jacquard Chaddars, Terry Towels and Patta Chaddars.",
    url: "/",
    siteName: "Padmalaya Terryweaves",
    locale: "en_IN",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F4F5F9",
  width: "device-width",
  initialScale: 1,
};

const org = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Padmalaya Terryweaves",
  url: "https://www.padmalayaterryweaves.com/",
  email: "enquiries@padmalayaterryweaves.com",
  telephone: "+91 93705 88999",
  address: {
    "@type": "PostalAddress",
    streetAddress: "149/150, MIDC, Akkalkot Road",
    addressLocality: "Solapur",
    addressRegion: "Maharashtra",
    postalCode: "413006",
    addressCountry: "IN",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${deva.variable}`}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      </body>
    </html>
  );
}
