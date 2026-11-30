import Enquiry from "@/components/Enquiry";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Loupe from "@/components/Loupe";
import Mill from "@/components/Mill";
import OffscreenPause from "@/components/OffscreenPause";
import PileBand from "@/components/PileBand";
import Process from "@/components/Process";
import Products from "@/components/Products";
import Ribbons from "@/components/Ribbons";
import WhatsAppFloat from "@/components/WhatsAppFloat";

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Ribbons />
        <Products />
        <PileBand />
        <Mill />
        <Process />
        <Enquiry />
      </main>
      <Footer />
      <Loupe />
      <WhatsAppFloat />
      <OffscreenPause />
    </>
  );
}
