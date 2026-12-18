import { useState } from "react";
import Field, { inputClass } from "../../../components/dashboard/Field";
import FormModal from "../../../components/dashboard/FormModal";
import { MENU_CATEGORIES } from "../../../data/menuPhotos";
import { checkMenu, checkPrice, readPrice } from "../../../utils/adminForms";
import { MenuPhotoField } from "./MenuThumb";

// Menu baru: nama, kategori, foto, lalu centang cabang yang menjual beserta harganya masing-masing.
export default function MenuFormModal({ branches, currentStore, onSave, onClose }) {
  const [values, setValues] = useState({ name: "", category: "" });
  const [file, setFile] = useState(null);
  const [prices, setPrices] = useState(() => Object.fromEntries(branches.map(({ id_store }) => [id_store, { on: id_store === currentStore, price: "" }])));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const setPrice = (id, change) => setPrices({ ...prices, [id]: { ...prices[id], ...change } });
  const chosen = branches.filter(({ id_store }) => prices[id_store].on);

  async function submit() {
    const found = checkMenu(values);
    for (const { id_store } of chosen) {
      const message = checkPrice(prices[id_store].price);
      if (message) found[`price-${id_store}`] = message;
    }
    if (!chosen.length) found.stores = "Pilih minimal satu cabang yang menjual menu ini.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setError(null);
    try {
      await onSave({
        name: values.name.trim(),
        category: values.category,
        file,
        stores: chosen.map(({ id_store }) => ({ id_store, price: readPrice(prices[id_store].price) })),
      });
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <FormModal title="Tambah menu" description="Menu langsung tampil di website cabang yang dicentang." width="38rem" busy={busy} error={error} onSubmit={submit} onClose={onClose}>
      <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
        <Field label="Nama menu" required error={errors.name}>
          {(props) => <input {...props} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} maxLength={80} autoComplete="off" className={inputClass} />}
        </Field>
        <Field label="Kategori" required error={errors.category}>
          {(props) => (
            <select {...props} value={values.category} onChange={(event) => setValues({ ...values, category: event.target.value })} className={inputClass}>
              <option value="">Pilih…</option>
              {MENU_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          )}
        </Field>
      </div>
      <MenuPhotoField item={{ category: values.category }} file={file} onPick={setFile} />

      <fieldset className="grid gap-2.5">
        <legend className="mb-2 text-[13px] font-semibold">Dijual di cabang</legend>
        {branches.map(({ id_store, nama_cabang }) => (
          <div key={id_store} className="grid items-start gap-3 rounded-xl border border-dash-line px-3.5 py-3 sm:grid-cols-[1fr_11rem]">
            <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold">
              <input type="checkbox" aria-label={`Dijual di ${nama_cabang}`} checked={prices[id_store].on} onChange={(event) => setPrice(id_store, { on: event.target.checked })} className="size-4.5 accent-dash-green" />
              {nama_cabang}
            </label>
            <Field label={`Harga di ${nama_cabang}`} error={errors[`price-${id_store}`]}>
              {(props) => (
                <input {...props} inputMode="numeric" placeholder="Contoh: 15000" disabled={!prices[id_store].on} value={prices[id_store].price} onChange={(event) => setPrice(id_store, { price: event.target.value })} className={inputClass} />
              )}
            </Field>
          </div>
        ))}
        {errors.stores && <p className="text-[13px] text-dash-danger">{errors.stores}</p>}
      </fieldset>
    </FormModal>
  );
}
