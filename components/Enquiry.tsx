import OrderForm from "./OrderForm";
import { SITE } from "@/lib/site";

export default function Enquiry() {
  return (
    <section className="block enquiry" id="enquiry" aria-labelledby="enquiry-title">
      <div className="wrap enquiry-grid">
        <div className="enquiry-side">
          <h2 id="enquiry-title">Ask for a quote</h2>
          <p className="intro">The form reaches our team by email. For a faster answer, call or message us on WhatsApp.</p>
          <dl className="contacts">
            <div>
              <dt>New orders and quotes</dt>
              <dd><a className="thread-link" href={`mailto:${SITE.enquiries}`}>{SITE.enquiries}</a></dd>
            </div>
            <div>
              <dt>Help with an existing order</dt>
              <dd><a className="thread-link" href={`mailto:${SITE.helpdesk}`}>{SITE.helpdesk}</a></dd>
            </div>
            <div>
              <dt>Phone and WhatsApp</dt>
              <dd><a className="thread-link" href={`tel:${SITE.phoneTel}`}>{SITE.phoneDisplay}</a></dd>
            </div>
            <div>
              <dt>Mill</dt>
              <dd>
                {SITE.street}
                <br />
                {SITE.city}
                <br />
                <a className="map thread-link" href={SITE.maps} target="_blank" rel="noopener">Open in Google Maps</a>
              </dd>
            </div>
          </dl>
        </div>
        <OrderForm />
      </div>
    </section>
  );
}
