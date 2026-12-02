"use client";
// The order desk. Two kinds of enquiry, tap-to-pick products, quantities and topics, a thread meter that
// fills as the essentials are filled in, inline help when something's missing, and a woven send.
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import gsap from "gsap";
import LotusMark from "./LotusMark";
import { WaIcon } from "./icons";
import { PRODUCTS, SITE, TOPICS, waLink } from "@/lib/site";
import { prefersReduced } from "@/lib/weave";

type Kind = "order" | "support";
type Fields = {
  name: string; company: string; phone: string; email: string;
  product: string; quantity: string; topic: string; orderRef: string; message: string; website: string;
};
type Key = keyof Fields;
const EMPTY: Fields = {
  name: "", company: "", phone: "", email: "",
  product: PRODUCTS[0], quantity: "", topic: TOPICS[0], orderRef: "", message: "", website: "",
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+0-9 ()-]{8,20}$/;
const REQUIRED: Key[] = ["name", "phone", "email", "message"];
const QTY = ["100", "500", "1000", "5000+"];
const HINTS: Record<string, string> = {
  "Jacquard chaddars": "Size, design, colours, packing, delivery city",
  "Terry towels": "Size, GSM, colours, border, packing, delivery city",
  "Napkins": "Style, colours, quantity in dozens, delivery city",
  "Bath mats": "Size, colours, packing, delivery city",
  "Bath robes": "Sizes, quantity, logo or plain, delivery city",
  "Patta chaddars": "Size, stripe colours, packing, delivery city",
  "More than one": "Products, sizes, GSM, colours, packing, delivery city",
};

function check(f: Fields, kind: Kind) {
  const e: Partial<Record<Key, string>> = {};
  if (!f.name.trim()) e.name = "Add your name.";
  const ph = f.phone.trim();
  if (!PHONE_RE.test(ph)) e.phone = ph ? "Use digits, spaces, + or brackets, at least 8 characters." : "Add a phone or WhatsApp number.";
  const em = f.email.trim();
  if (!EMAIL_RE.test(em)) e.email = em ? "That email doesn't look right." : kind === "order" ? "Add your email so we can send the quote." : "Add your email so we can reply.";
  if (!f.message.trim()) e.message = kind === "order" ? "Tell us what you'd like woven." : "Tell us what you need help with.";
  return e;
}

function Field({ id, label, note, error, ok, full, children }: {
  id: string; label: string; note?: string; error?: string; ok?: boolean; full?: boolean; children: ReactNode;
}) {
  return (
    <div className={`field${full ? " full" : ""}${error ? " bad" : ""}${ok ? " ok" : ""}`}>
      <label htmlFor={id}>
        {label}
        {note && <span> ({note})</span>}
      </label>
      <div className="control">
        {children}
        <span className="thread" aria-hidden="true" />
        <span className="knot" aria-hidden="true" />
      </div>
      {error && (
        <p className="err" id={`${id}-err`}>
          {error}
        </p>
      )}
    </div>
  );
}

export default function OrderForm() {
  const [kind, setKind] = useState<Kind>("order");
  const [f, setF] = useState<Fields>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [failure, setFailure] = useState("");
  const [sent, setSent] = useState<{ first: string; email: string; preview: boolean; kind: Kind } | null>(null);
  const startedAt = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const sentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
    // "Ask for a quote" under a product picks that product here
    const onQuote = (e: Event) => {
      const product = (e as CustomEvent<{ product: string }>).detail?.product;
      setKind("order");
      if (product && (PRODUCTS as readonly string[]).includes(product)) setF((o) => ({ ...o, product }));
    };
    addEventListener("pt:quote", onQuote);
    return () => removeEventListener("pt:quote", onQuote);
  }, []);

  const errors = check(f, kind);
  const shown = (k: Key) => (touched[k] || submitted ? errors[k] : undefined);
  const good = (k: Key) => !errors[k] && !!f[k].trim();
  const woven = REQUIRED.filter(good).length;

  const set = (k: Key) => (e: { target: { value: string } }) => setF((o) => ({ ...o, [k]: e.target.value }));
  const blur = (k: Key) => () => setTouched((t) => ({ ...t, [k]: true }));
  const aria = (k: Key, id: string) => ({
    "aria-invalid": shown(k) ? true : undefined,
    "aria-describedby": shown(k) ? `${id}-err` : undefined,
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const bad = REQUIRED.filter((k) => errors[k]);
    if (bad.length) {
      const form = formRef.current!;
      const first = form.querySelector<HTMLElement>(`[name="${bad[0]}"]`);
      first?.focus();
      if (!prefersReduced()) {
        bad.forEach((k) => {
          const el = form.querySelector(`[name="${k}"]`)?.closest(".field");
          el?.classList.remove("shake");
          void (el as HTMLElement | null)?.offsetWidth;
          el?.classList.add("shake");
        });
      }
      return;
    }
    setStatus("sending");
    setFailure("");
    const order = kind === "order";
    const body = {
      type: kind,
      name: f.name, company: f.company, phone: f.phone, email: f.email,
      product: order ? f.product : "", quantity: order ? f.quantity : "",
      topic: order ? "" : f.topic, orderRef: order ? "" : f.orderRef,
      message: f.message, website: f.website, startedAt: startedAt.current,
    };
    try {
      const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "The enquiry didn't go through.");
      setSent({ first: f.name.trim().split(/\s+/)[0], email: f.email.trim(), preview: !!j.preview, kind });
      setStatus("sent");
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "The enquiry didn't go through.");
      setStatus("error");
    }
  }

  function again() {
    setF((o) => ({ ...EMPTY, name: o.name, company: o.company, phone: o.phone, email: o.email }));
    setTouched({});
    setSubmitted(false);
    setStatus("idle");
    setSent(null);
    startedAt.current = Date.now() - 4000;
  }

  // the card folds over to a woven tag when the enquiry goes through
  useEffect(() => {
    if (status !== "sent" || !sentRef.current) return;
    const el = sentRef.current;
    el.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
    if (prefersReduced()) return;
    const tl = gsap.timeline();
    tl.from(el, { rotateX: -78, opacity: 0, transformOrigin: "50% 0%", transformPerspective: 900, duration: 0.75, ease: "power3.out" })
      .from(el.querySelector(".sent-mark"), { scale: 0.2, rotate: -50, opacity: 0, duration: 0.8, ease: "back.out(2.2)" }, "-=.35")
      .from(el.querySelectorAll(".burst i"), { scaleY: 0, opacity: 0, stagger: 0.025, duration: 0.5, ease: "power2.out" }, "-=.55")
      .to(el.querySelectorAll(".burst i"), { opacity: 0, duration: 0.6, ease: "power1.in" }, "+=.4")
      .from(el.querySelectorAll(".sent-body > *"), { y: 14, opacity: 0, stagger: 0.08, duration: 0.45, ease: "power2.out" }, 0.55);
    return () => {
      tl.kill();
    };
  }, [status]);

  const order = kind === "order";

  if (status === "sent" && sent) {
    const to = sent.kind === "order" ? SITE.enquiries : SITE.helpdesk;
    return (
      <div className="form-card sent" ref={sentRef} role="status" aria-live="polite">
        <div className="sent-seal" aria-hidden="true">
          <span className="burst">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ "--r": `${i * (360 / 14)}deg` } as CSSProperties} />
            ))}
          </span>
          <LotusMark className="sent-mark" shineId="shine-sent" />
        </div>
        <div className="sent-body">
          <h3 tabIndex={-1}>Thank you, {sent.first}.</h3>
          {sent.preview ? (
            <p>
              This was a test from a preview link, so nothing was sent. On padmalayaterryweaves.com this goes to {to} and a
              copy goes to {sent.email}.
            </p>
          ) : (
            <p>
              Your {sent.kind === "order" ? "enquiry" : "message"} is with our team. A copy is on its way to {sent.email}, and
              we&apos;ll reply within one working day.
            </p>
          )}
          <div className="sent-actions">
            <button type="button" className="btn btn-quiet" onClick={again}>
              Send another
            </button>
            <a className="btn btn-quiet" href={waLink()} target="_blank" rel="noopener">
              <WaIcon />
              WhatsApp us
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="form-card">
      <form ref={formRef} noValidate onSubmit={submit} aria-describedby="meter-label">
        <div className="meter">
          <span className="meter-threads" aria-hidden="true">
            {REQUIRED.map((k, i) => (
              <i key={k} className={i < woven ? "on" : ""} />
            ))}
          </span>
          <span className="meter-label" id="meter-label">
            {woven === REQUIRED.length ? "Ready to send" : `${woven} of ${REQUIRED.length} filled in`}
          </span>
        </div>

        <fieldset className={`seg${order ? "" : " right"}`}>
          <legend className="sr-only">Type of enquiry</legend>
          <span className="seg-thumb" aria-hidden="true" />
          <input type="radio" id="t-order" name="type" value="order" checked={order} onChange={() => setKind("order")} />
          <label htmlFor="t-order">New order / quote</label>
          <input type="radio" id="t-support" name="type" value="support" checked={!order} onChange={() => setKind("support")} />
          <label htmlFor="t-support">Existing order</label>
        </fieldset>

        <div className="fields">
          <Field id="f-name" label="Your name" error={shown("name")} ok={good("name")}>
            <input id="f-name" name="name" autoComplete="name" maxLength={100} value={f.name} onChange={set("name")} onBlur={blur("name")} {...aria("name", "f-name")} />
          </Field>
          <Field id="f-company" label="Company" note="optional" ok={!!f.company.trim()}>
            <input id="f-company" name="company" autoComplete="organization" maxLength={120} value={f.company} onChange={set("company")} />
          </Field>
          <Field id="f-phone" label="Phone or WhatsApp" error={shown("phone")} ok={good("phone")}>
            <input id="f-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="+91" value={f.phone} onChange={set("phone")} onBlur={blur("phone")} {...aria("phone", "f-phone")} />
          </Field>
          <Field id="f-email" label="Email" error={shown("email")} ok={good("email")}>
            <input id="f-email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={160} value={f.email} onChange={set("email")} onBlur={blur("email")} {...aria("email", "f-email")} />
          </Field>

          {order ? (
            <>
              <fieldset className="field full picks">
                <legend>Product</legend>
                <div className="chips prod-chips">
                  {PRODUCTS.map((p) => (
                    <label key={p} className={`chip prod-chip${f.product === p ? " on" : ""}`}>
                      <input type="radio" name="product" value={p} checked={f.product === p} onChange={set("product")} />
                      <span className={`mini mini-${p.split(" ")[0].toLowerCase()}`} aria-hidden="true" />
                      <span>{p}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="field full qty">
                <label htmlFor="f-qty">
                  Quantity <span>(pieces)</span>
                </label>
                <div className="qty-row">
                  <div className="control">
                    <input id="f-qty" name="quantity" inputMode="numeric" maxLength={40} placeholder="500" value={f.quantity} onChange={set("quantity")} />
                    <span className="thread" aria-hidden="true" />
                  </div>
                  <div className="chips" role="group" aria-label="Quick quantities">
                    {QTY.map((q) => (
                      <button key={q} type="button" className={`chip${f.quantity === q ? " on" : ""}`} aria-pressed={f.quantity === q} onClick={() => setF((o) => ({ ...o, quantity: q }))}>
                        {q === "1000" ? "1,000" : q === "5000+" ? "5,000+" : q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <fieldset className="field full picks">
                <legend>What do you need help with?</legend>
                <div className="chips">
                  {TOPICS.map((t) => (
                    <label key={t} className={`chip${f.topic === t ? " on" : ""}`}>
                      <input type="radio" name="topic" value={t} checked={f.topic === t} onChange={set("topic")} />
                      <span>{t}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field id="f-ref" label="Order number" note="optional" ok={!!f.orderRef.trim()}>
                <input id="f-ref" name="orderRef" maxLength={60} value={f.orderRef} onChange={set("orderRef")} />
              </Field>
            </>
          )}

          <Field id="f-msg" label="Details" error={shown("message")} ok={good("message")} full>
            <textarea
              id="f-msg"
              name="message"
              maxLength={3000}
              rows={5}
              placeholder={order ? HINTS[f.product] : "What happened, and what you'd like us to do"}
              value={f.message}
              onChange={set("message")}
              onBlur={blur("message")}
              {...aria("message", "f-msg")}
            />
          </Field>
        </div>

        <div className="hp" aria-hidden="true">
          <label htmlFor="f-website">Website</label>
          <input id="f-website" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
        </div>

        <div className="form-foot">
          <button className={`btn send${status === "sending" ? " sending" : ""}`} type="submit" disabled={status === "sending"}>
            <span className="send-label">{status === "sending" ? "Sending…" : order ? "Send enquiry" : "Send message"}</span>
            <span className="send-run" aria-hidden="true">
              <i />
            </span>
          </button>
          <p>We reply within one working day.</p>
        </div>
        {status === "error" && (
          <div className="status err" role="alert">
            {failure} Try again, or email <a href={`mailto:${order ? SITE.enquiries : SITE.helpdesk}`}>{order ? SITE.enquiries : SITE.helpdesk}</a>.
          </div>
        )}
      </form>
    </div>
  );
}
