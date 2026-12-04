import FootFringe from "./FootFringe";
import LiveBand from "./LiveBand";
import LotusMark from "./LotusMark";
import { SITE } from "@/lib/site";

export default function Footer() {
  return (
    <>
      <footer className="site-footer">
        <LiveBand />
        <div className="wrap foot-inner">
          <div className="foot-grid">
            <div>
              <a className="brand" href="#top" aria-label="Back to top">
                <LotusMark className="brand-mark" shineId="shine-foot" />
                <span className="wordmark">
                  <b>PADMALAYA</b>
                  <small>TERRYWEAVES</small>
                </span>
              </a>
              <p className="foot-deva" lang="mr">पद्मालय टेरीवीव्स</p>
              <p className="foot-tag">Manufacturers &amp; traders of Terry Towels, Napkins, Bath Linen and Solapuri Chaddars</p>
            </div>
            <div>
              <h3>Write or call</h3>
              <ul>
                <li><a className="thread-link" href={`mailto:${SITE.enquiries}`}>{SITE.enquiries}</a></li>
                <li><a className="thread-link" href={`mailto:${SITE.helpdesk}`}>{SITE.helpdesk}</a></li>
                <li><a className="thread-link" href={`tel:${SITE.phoneTel}`}>{SITE.phoneDisplay}</a></li>
              </ul>
            </div>
            <div>
              <h3>Mill</h3>
              <p>
                {SITE.street}
                <br />
                {SITE.city}
              </p>
            </div>
          </div>
          <div className="foot-base">
            <span>© {new Date().getFullYear()} Padmalaya Terryweaves</span>
            <span>padmalayaterryweaves.com</span>
          </div>
        </div>
      </footer>
      <FootFringe />
    </>
  );
}
