"use client";
// The sample slip: the buyer's shortlist as a mill docket, sent in one go on WhatsApp, by email (the site's
// enquiry form endpoint) or copied.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { enquiryProduct, slipText, waSlipLink } from "@/lib/slip";
import { useCatalogue, useCatalogueData } from "./CatalogueProvider";
import { shadeByName } from "@/lib/catalogue";
import Pic from "./Pic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+0-9 ()-]{8,20}$/;
type Field = "name" | "company" | "phone" | "email" | "website";
const EMPTY: Record<Field, string> = { name: "", company: "", phone: "", email: "", website: "" };

function check(f: Record<Field, string>) {
  const e: Partial<Record<Field, string>> = {};
  if (!f.name.trim()) e.name = "Add your name.";
  if (!PHONE_RE.test(f.phone.trim())) e.phone = f.phone.trim() ? "Use digits, spaces, + or brackets, at least 8 characters." : "Add a phone or WhatsApp number.";
  if (!EMAIL_RE.test(f.email.trim())) e.email = f.email.trim() ? "That email doesn't look right." : "Add your email so we can send the quote.";
  return e;
}

export default function SampleSlip({ open, onClose }: { open: boolean; onClose(): void }) {
  const { slip, slipRef, record, removeLine, setQty } = useCatalogue();
  const { items: ITEMS, chapterOf } = useCatalogueData();
  const panel = useRef<HTMLDivElement>(null);
  const startedAt = useRef(0);
  const [form, setForm] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [errs, setErrs] = useState<Partial<Record<Field, string>>>({});
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    if (!open) return;
    startedAt.current = Date.now();
    setDate(new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }));
    setMsg("");
    document.documentElement.classList.add("cat-lock");
    const el = panel.current!;
    const t = setTimeout(() => el.querySelector<HTMLElement>(".cat-x")?.focus({ preventScroll: true }), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const all = [...el.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input:not([tabindex='-1'])")].filter((x) => x.offsetParent !== null);
      if (!all.length) return;
      if (e.shiftKey && document.activeElement === all[0]) {
        e.preventDefault();
        all[all.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === all[all.length - 1]) {
        e.preventDefault();
        all[0].focus();
      }
    };
    addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      removeEventListener("keydown", key);
      if (!document.getElementById("cat-sheet")?.classList.contains("is-open")) document.documentElement.classList.remove("cat-lock");
    };
  }, [open, onClose]);

  // opening the form brings its first field into view
  useEffect(() => {
    if (form) panel.current?.querySelector<HTMLInputElement>('.cat-slip-form input[name="name"]')?.focus();
  }, [form]);

  const set = (k: Field) => (e: { target: { value: string } }) => setF((o) => ({ ...o, [k]: e.target.value }));

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const found = check(f);
    setErrs(found);
    if (Object.keys(found).length || !slip.length) {
      if (!slip.length) setMsg("Add a design to your slip first.");
      return;
    }
    setSending(true);
    setMsg("Sending…");
    // the enquiry endpoint ignores anything sent within 3 s of opening (a spam trap); wait it out
    const wait = 3100 - (Date.now() - startedAt.current);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      const r = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "order", name: f.name, company: f.company, phone: f.phone, email: f.email,
          product: enquiryProduct(slip, ITEMS), quantity: "", message: slipText(slip, ITEMS),
          slip: slip.map(({ id, shade, hex, sizes, qty }) => ({ id, shade, hex, sizes, qty })), website: f.website, startedAt: startedAt.current,
        }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; preview?: boolean; error?: string };
      if (!r.ok || !j.ok) throw new Error(j.error || "The list didn't go through.");
      setMsg(j.preview ? "Test run: this preview site doesn't send email." : `Sent. Your list is with our team, and a copy is on its way to ${f.email.trim()}.`);
      setForm(false);
    } catch (err) {
      setMsg(`${err instanceof Error ? err.message : "The list didn't go through."} Or send it on WhatsApp.`);
    } finally {
      setSending(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(slipText(slip, ITEMS));
      setMsg("Copied. Paste it into WhatsApp or an email to us.");
    } catch {
      setMsg("Copying is blocked here; use Send on WhatsApp instead.");
    }
  };

  const field = (k: "name" | "company" | "phone" | "email", label: string, type: string, auto: string, note?: string) => (
    <label className="cat-field">
      <span>{label}{note && <small> {note}</small>}</span>
      <input name={k} type={type} autoComplete={auto} value={f[k]} onChange={set(k)} maxLength={k === "phone" ? 20 : 160}
        aria-invalid={!!errs[k as Field]} aria-describedby={errs[k as Field] ? `cat-err-${k}` : undefined} inputMode={k === "phone" ? "tel" : undefined} />
      {errs[k as Field] && <span className="cat-err" id={`cat-err-${k}`}>{errs[k as Field]}</span>}
    </label>
  );

  return (
    <div id="cat-slip" className={`cat-sheet cat-slip${open ? " is-open" : ""}`} role="dialog" aria-modal="true" aria-labelledby="cat-slip-title" aria-hidden={!open} inert={!open}>
      <div className="cat-veil" onClick={onClose} />
      <div className={`cat-panel cat-slip-panel${form ? " is-emailing" : ""}`} ref={panel}>
        <div className="cat-slip-head">
          <div>
            <h2 id="cat-slip-title">Sample slip</h2>
            <p>Padmalaya Terryweaves, Solapur · {date}</p>
            <span className="cat-stamp">For quotation</span>
          </div>
          <button className="cat-x" type="button" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <ul className="cat-slip-list">
          {slip.length ? (
            slip.map((l, i) => {
              const it = ITEMS[l.id];
              const detail = [l.shade, l.sizes.join(", ")].filter(Boolean).join(" · ") || chapterOf(it).title;
              const picked = shadeByName(it, l.shade || null);
              const hexes = picked ? [picked[1]] : it.shades && it.real ? (it.realName ? [it.real[0]] : it.real) : (it.yarns ?? []).map(([, h]) => h);
              return (
                <li className="cat-line" key={`${l.id}-${i}`}>
                  {l.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.thumb} alt="" />
                  ) : (
                    <Pic base={it.img} w={it.w} h={it.h} alt="" sizes="64px" />
                  )}
                  <div>
                    <b>{it.name}</b>
                    <small>{detail}</small>
                    {hexes.length > 0 && <small className="cat-hexes">{hexes.map((h) => <span key={h}><i className="cat-chip" style={{ background: h }} />{h}</span>)}</small>}
                    <label className="cat-qty">
                      Quantity <input type="text" inputMode="numeric" data-q={i} value={l.qty} placeholder="e.g. 500" maxLength={12} onChange={(e) => setQty(i, e.target.value)} />
                    </label>
                  </div>
                  <button className="cat-rm" type="button" data-rm={i} aria-label={`Remove ${it.name}`} onClick={() => removeLine(i)}>✕</button>
                </li>
              );
            })
          ) : (
            <li className="cat-slip-empty">
              <b>Your slip is empty</b>Open any design and tap “Add to sample slip”. We will quote the whole list at once.
            </li>
          )}
        </ul>
        <div className="cat-slip-foot">
          {!form && slip.length > 0 && (
            <fieldset className="cat-slip-who">
              <legend>So we know whose list this is (optional)</legend>
              <input type="text" name="wa-name" aria-label="Your name" placeholder="Your name" autoComplete="name" maxLength={100} value={f.name} onChange={set("name")} />
              <input type="tel" name="wa-phone" aria-label="Your WhatsApp number" placeholder="WhatsApp number" autoComplete="tel" inputMode="tel" maxLength={20} value={f.phone} onChange={set("phone")} />
            </fieldset>
          )}
          <a className="btn cat-slip-wa" href={waSlipLink(slip, ITEMS, slipRef)} onClick={() => record(slip, { name: f.name, phone: f.phone })} target="_blank" rel="noopener">Send on WhatsApp</a>
          <button className="btn btn-quiet cat-slip-email-toggle" type="button" aria-expanded={form} onClick={() => setForm((x) => !x)}>Email the list</button>
          <button className="btn btn-quiet" type="button" onClick={copy}>Copy the list</button>
          {form && (
            <form className="cat-slip-form" onSubmit={send} noValidate>
              {field("name", "Name", "text", "name")}
              {field("company", "Company", "text", "organization", "optional")}
              {field("phone", "Phone or WhatsApp", "tel", "tel")}
              {field("email", "Email", "email", "email")}
              <label className="cat-hp" aria-hidden="true">
                Website <input name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
              </label>
              <button className="btn" type="submit" disabled={sending}>{sending ? "Sending…" : "Send by email"}</button>
            </form>
          )}
          <p className="cat-slip-msg" aria-live="polite">{msg}</p>
        </div>
      </div>
    </div>
  );
}
