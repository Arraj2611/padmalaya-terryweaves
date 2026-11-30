import LoomStage from "./LoomStage";
import ThreadStream from "./ThreadStream";
import { WaIcon } from "./icons";
import { waLink } from "@/lib/site";

export default function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <ThreadStream />
      <div className="wrap hero-grid">
        <div className="hero-text">
          <p className="lead">Manufacturers &amp; traders of</p>
          <h1 id="hero-title" className="hero-title">
            <span className="ln"><span>Jacquard Chaddars</span></span>
            <span className="ln"><span>Terry Towels</span></span>
            <span className="ln"><span>Patta Chaddars</span></span>
          </h1>
          <p className="hero-copy">
            Woven at our own mill in Solapur for wholesalers, retailers, hotels and private labels across India. Tell us the
            size, weight and quantity, and we&apos;ll send you a quote.
          </p>
          <div className="hero-actions">
            <a className="btn" href="#enquiry">Get a quote</a>
            <a className="btn btn-quiet" href={waLink()} target="_blank" rel="noopener">
              <WaIcon />
              Chat on WhatsApp
            </a>
          </div>
          <p className="deva" lang="mr">पद्मालय टेरीवीव्स, सोलापूर</p>
        </div>
        <LoomStage />
      </div>
    </section>
  );
}
