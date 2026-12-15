// Shown at once while an admin page loads its data, so a tap never feels ignored.
export default function Loading() {
  return (
    <div className="adm-loading" role="status" aria-label="Loading">
      <div className="adm-skel adm-skel-h" />
      <div className="adm-skel-row">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="adm-skel adm-skel-tile" />)}
      </div>
      <div className="adm-skel adm-skel-block" />
      <div className="adm-skel adm-skel-block" />
    </div>
  );
}
