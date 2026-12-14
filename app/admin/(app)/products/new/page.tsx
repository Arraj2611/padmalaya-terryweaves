import Link from "next/link";
import { notFound } from "next/navigation";
import { CHAPTERS } from "@/lib/catalogue";
import { FIXED_KINDS } from "@/lib/catalogue-overrides";
import ProductForm from "@/components/admin/ProductForm";
import { addProductAction } from "../../../actions";

export default async function NewProduct({ searchParams }: { searchParams: Promise<{ kind?: string; error?: string }> }) {
  const { kind = "", error } = await searchParams;
  const chapter = CHAPTERS.find((c) => c.id === kind);
  if (!chapter || FIXED_KINDS.includes(chapter.id)) notFound();
  return (
    <>
      <p><Link href={`/admin/products#${chapter.id}`}>← Products</Link></p>
      <h1>Add a design to {chapter.title}</h1>
      {error && <p className="adm-err">{error}</p>}
      <div className="adm-card"><ProductForm action={addProductAction} submit="Add to the catalogue" kind={chapter.id} /></div>
    </>
  );
}
