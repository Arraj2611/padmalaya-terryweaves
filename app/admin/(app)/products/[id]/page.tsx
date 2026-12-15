import SubmitButton from "@/components/admin/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { imgSrc } from "@/lib/catalogue";
import { adminCatalogue } from "@/lib/admin/catalogue-admin";
import ProductForm from "@/components/admin/ProductForm";
import { Notice } from "@/components/admin/ui";
import { deleteProductAction, resetProductAction, saveProductAction } from "../../../actions";

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { chapters } = await adminCatalogue();
  const found = chapters.flatMap((c) => c.entries.map((e) => ({ ...e, chapter: c.chapter }))).find((e) => e.item.id === id);
  if (!found) notFound();
  const { item, chapter, added, fixed, hidden, order, original, changed } = found;
  return (
    <>
      <p><Link href={`/admin/products#${chapter.id}`}>← Products</Link></p>
      <h1>{item.name}</h1>
      <p className="adm-sub">{chapter.title}{added ? ", added here" : ""}</p>
      <Notice sp={sp} />
      {!added && original?.map && (
        <p className="adm-muted">This design&apos;s colour preview re-dyes the photo live. A new photo turns that preview off; the colour and size choices stay.</p>
      )}
      <div className="adm-card">
        <ProductForm action={saveProductAction} submit="Save" item={item} fixed={fixed} hidden={hidden} order={order} original={original} photoSrc={imgSrc(item.img, 480)} />
      </div>
      {!added && changed && (
        <details className="adm-card" style={{ marginTop: 14 }}>
          <summary>Put back the original</summary>
          <form action={resetProductAction} className="adm-acts">
            <input type="hidden" name="id" value={item.id} />
            <span className="adm-muted">Undoes every change to this design: text, photo, position and whether it&apos;s hidden.</span>
            <SubmitButton className="adm-btn danger">Put back the original</SubmitButton>
          </form>
        </details>
      )}
      {added && (
        <details className="adm-card" style={{ marginTop: 14 }} open={!!sp.confirm}>
          <summary>Delete this design</summary>
          <form action={deleteProductAction} className="adm-acts">
            <input type="hidden" name="id" value={item.id} />
            <label className="adm-muted">Type delete to confirm <input name="confirm" autoComplete="off" /></label>
            <SubmitButton className="adm-btn danger">Delete for good</SubmitButton>
          </form>
          <p className="adm-muted">To take it off the site for now, tick Hide instead.</p>
        </details>
      )}
    </>
  );
}
