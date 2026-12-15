"use client";
// Picks a photo, makes the 160, 480 and 960 px WebP copies the catalogue uses, uploads them, and keeps the result in
// a hidden "photo" field for the product form to save.
import { useState } from "react";

const WIDTHS = [160, 480, 960] as const;
const src = (base: string, w: number) => `${base}-${w}.webp`;

async function toWebp(img: ImageBitmap, width: number): Promise<Blob> {
  const height = Math.round((img.height / img.width) * width);
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.86));
  if (!blob || blob.type !== "image/webp") throw new Error("This browser can't make WebP images. Try Chrome or a newer Safari.");
  return blob;
}

export default function PhotoInput({ current, currentSrc, required }: { current?: string; currentSrc?: string; required?: boolean }) {
  const [value, setValue] = useState("");
  const [preview, setPreview] = useState(currentSrc ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setBusy(true);
    try {
      if (file.size > 25_000_000) throw new Error("That file is over 25 MB.");
      const img = await createImageBitmap(file);
      if (img.width < 480) throw new Error("That photo is too small. Use one at least 480 px wide, ideally 960 or more.");
      const fd = new FormData();
      for (const w of WIDTHS) fd.append(`f${w}`, await toWebp(img, w), `img-${w}.webp`);
      fd.append("w", "960");
      fd.append("h", String(Math.round((img.height / img.width) * 960)));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.base) throw new Error(out.error || "The upload failed. Try again.");
      setValue(JSON.stringify(out));
      setPreview(src(out.base, 480));
    } catch (x) {
      setErr(x instanceof Error ? x.message : "The photo couldn't be read.");
      e.target.value = "";
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="adm-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview} alt="" />}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} disabled={busy} required={required && !value && !current} />
      <input type="hidden" name="photo" value={value} />
      {busy && <span className="adm-muted">Resizing and uploading…</span>}
      {value && !busy && <span className="adm-muted">New photo ready. It goes live when you save.</span>}
      {err && <span className="adm-err">{err}</span>}
      <span className="adm-muted">A clear photo on a plain light background works best, square or a little taller than wide.</span>
    </div>
  );
}
