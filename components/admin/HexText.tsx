/** Text with a chip of the real colour before every hex, so an enquiry's shades can be seen at a glance. */
export default function HexText({ text }: { text: string }) {
  return text.split(/(#[0-9A-Fa-f]{6}\b)/).map((t, i) =>
    i % 2 ? (
      <span key={i} style={{ whiteSpace: "nowrap" }}>
        <i aria-hidden="true" style={{ display: "inline-block", width: 13, height: 13, marginRight: 4, verticalAlign: -2, background: t, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.15)" }} />
        {t}
      </span>
    ) : t,
  );
}
