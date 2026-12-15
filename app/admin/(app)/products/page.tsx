import SubmitButton from "@/components/admin/SubmitButton";
import Link from "next/link";
import { imgSrc } from "@/lib/catalogue";
import { FIXED_KINDS } from "@/lib/catalogue-overrides";
import { adminCatalogue } from "@/lib/admin/catalogue-admin";
import { Notice, PageHead } from "@/components/admin/ui";
import { IDownload, IPlus } from "@/components/admin/icons";
import { saveChapterAction } from "../../actions";

export default async function Products({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { chapters } = await adminCatalogue();
  return (
    <>
      <PageHead
        title="Products"
        sub={<>The designs on the <Link href="/catalogue" target="_blank">catalogue page</Link>. Changes show there within a minute of saving.</>}
      >
        <a className="btn quiet" href="/api/admin/products/export"><IDownload size={18} /> Excel</a>
      </PageHead>
      <nav className="quick" aria-label="Chapters">
        {chapters.map(({ chapter: c }) => <a key={c.id} href={`#${c.id}`} className="qchip">{c.title}</a>)}
      </nav>
      <Notice sp={sp} />
      {chapters.map(({ chapter: c, original, entries }) => (
        <section key={c.id} id={c.id} className="chap">
          <div className="adm-section">
            <h2 style={{ margin: 0 }}>{c.title} <small className="adm-muted">{entries.filter((e) => !e.hidden).length} shown</small></h2>
            {!FIXED_KINDS.includes(c.id) && <Link className="btn quiet sm" href={`/admin/products/new?kind=${c.id}`}><IPlus size={16} /> Add a design</Link>}
          </div>
          <div className="adm-thumbs">
            {entries.map((e) => (
              <Link key={e.item.id} href={`/admin/products/${e.item.id}`} className={`adm-thumb ${e.hidden ? "is-hidden" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgSrc(e.item.img, 480)} alt="" loading="lazy" />
                <span>
                  <b>{e.item.name}</b>
                  <small className="adm-muted">{e.item.pile}</small>
                  <span className="adm-chips">
                    {e.hidden && <span className="adm-badge hidden">Hidden</span>}
                    {e.added && <span className="adm-badge soon">Added here</span>}
                    {e.changed && !e.added && <span className="adm-badge today">Edited</span>}
                  </span>
                </span>
              </Link>
            ))}
          </div>
          <details className="adm-card" style={{ marginTop: 10 }}>
            <summary>Edit the chapter&apos;s introduction</summary>
            <form action={saveChapterAction} className="adm-form" style={{ marginTop: 10 }}>
              <input type="hidden" name="kind" value={c.id} />
              <label className="wide">Introduction<textarea name="lead" defaultValue={c.lead} rows={3} /></label>
              <p className="adm-muted wide">Leave it empty and save to go back to the original: “{original.lead}”</p>
              <div className="wide"><SubmitButton className="adm-btn">Save introduction</SubmitButton></div>
            </form>
          </details>
        </section>
      ))}
    </>
  );
}
