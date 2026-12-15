import SubmitButton from "./SubmitButton";
import type { Item } from "@/lib/catalogue";
import { PRODUCTS } from "@/lib/site";
import PhotoInput from "./PhotoInput";

type Props = {
  action: (fd: FormData) => Promise<void>;
  submit: string;
  item?: Item;
  kind?: string;
  fixed?: boolean;
  hidden?: boolean;
  order?: number;
  original?: Item;
  photoSrc?: string;
};

export default function ProductForm({ action, submit, item, kind, fixed, hidden, order, original, photoSrc }: Props) {
  const ph = (k: keyof Item) => (original ? String(original[k] ?? "") : undefined);
  return (
    <form action={action} className="adm-form">
      {item && <input type="hidden" name="id" value={item.id} />}
      {kind && <input type="hidden" name="kind" value={kind} />}
      <div className="wide">
        <span className="adm-muted">Photo</span>
        <PhotoInput current={item?.img} currentSrc={photoSrc} required={!item} />
      </div>
      <label>Name<input name="name" defaultValue={item?.name} placeholder={ph("name")} required={!item} maxLength={80} /></label>
      <label>Short tag (weight, weave)<input name="pile" defaultValue={item?.pile} placeholder={ph("pile") || "450 GSM, dobby border"} required={!item} maxLength={60} /></label>
      <label>Shown under the enquiry as
        <select name="product" defaultValue={item?.product ?? ""}>
          <option value="">Chapter default</option>
          {PRODUCTS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label>Sizes line (optional)<input name="sizesText" defaultValue={item?.sizesText} placeholder={ph("sizesText") || "Sizes to order"} maxLength={80} /></label>
      <label>Position (lower shows first)<input name="order" type="number" defaultValue={order} step={1} /></label>
      {!fixed && (
        <label className="adm-check" style={{ alignSelf: "end" }}>
          <input type="checkbox" name="hidden" defaultChecked={hidden} /> Hide from the catalogue
        </label>
      )}
      <label className="wide">Description<textarea name="desc" defaultValue={item?.desc} placeholder={ph("desc")} required={!item} rows={3} maxLength={600} /></label>
      <label className="wide">Small note (optional)<input name="note" defaultValue={item?.note} maxLength={300} /></label>
      <div className="wide"><SubmitButton className="adm-btn">{submit}</SubmitButton></div>
    </form>
  );
}
