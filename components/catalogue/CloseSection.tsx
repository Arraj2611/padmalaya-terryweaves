import { waLink } from "@/lib/site";

export default function CloseSection() {
  return (
    <section className="cat-close" aria-labelledby="h-close">
      <div className="wrap">
        <div>
          <h2 id="h-close">Didn&apos;t see your design?</h2>
          <p>
            Our towels are woven to your spec. Send the size, GSM, shades, logo and packing, or a sample to match, and we will
            send you a quote.
          </p>
        </div>
        <div className="cat-acts">
          <a className="btn" href={waLink()} target="_blank" rel="noopener">Ask on WhatsApp</a>
          <button className="btn btn-quiet" type="button" data-open-slip>Your sample slip</button>
        </div>
      </div>
    </section>
  );
}
