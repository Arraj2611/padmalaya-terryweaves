// Initials on a colour picked from the name, so the same lead always gets the same colour.
const TONES = ["#26357A", "#A13E35", "#B8862B", "#1F6F6B", "#6B3E8C", "#2F6B3A", "#C2612A", "#3A5BA8"];

export function initials(name: string) {
  const w = name.replace(/\(.*?\)/g, "").trim().split(/\s+/).filter((x) => /[A-Za-z0-9]/.test(x));
  return ((w[0]?.[0] || "?") + (w.length > 1 ? w[1][0] : w[0]?.[1] || "")).toUpperCase();
}

export default function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const bg = TONES[h % TONES.length];
  return (
    <span className="av" aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.38), background: bg }}>
      {initials(name)}
    </span>
  );
}
