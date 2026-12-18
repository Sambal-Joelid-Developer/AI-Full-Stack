import { useState } from "react";
import Button from "../../../components/dashboard/Button";
import Field, { inputClass } from "../../../components/dashboard/Field";
import FormModal from "../../../components/dashboard/FormModal";
import { MENU_CATEGORIES } from "../../../data/menuPhotos";
import { checkMenu, checkPrice, readPrice } from "../../../utils/adminForms";
import MenuThumb, { MenuPhotoField } from "./MenuThumb";

const CONFIRM = {
  unlist: { button: "Ya, lepas", text: (item, branch) => `Lepas ${item.name} dari ${branch}? Menu ini tetap dijual di cabang lain.` },
  remove: { button: "Ya, hapus", text: (item) => `Hapus ${item.name}? Menu ini akan hilang dari semua cabang.` },
};

// attach = memasang menu katalog yang belum dijual cabang ini: cukup harganya.
// Selain itu: ubah nama/kategori/foto (semua cabang) + harga & status habis (cabang ini saja).
export default function MenuEditModal({ item, branchName, attach = false, onSave, onUnlist, onDelete, onClose }) {
  const [values, setValues] = useState({ name: item.name, category: item.category, price: attach ? "" : String(item.price), available: attach || item.available });
  const [file, setFile] = useState(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (actionError) {
      setError(actionError.message);
      setBusy(false);
    }
  }

  function submit() {
    const found = { ...(attach ? {} : checkMenu(values)) };
    const priceError = checkPrice(values.price);
    if (priceError) found.price = priceError;
    setErrors(found);
    if (Object.keys(found).length) return;
    run(() => onSave({
      name: values.name.trim(), category: values.category, price: readPrice(values.price), available: values.available, file, photoRemoved,
    }));
  }

  const footer = confirm ? (
    <>
      <p className="mr-auto text-sm text-pill-red">{CONFIRM[confirm].text(item, branchName)}</p>
      <Button disabled={busy} onClick={() => setConfirm(null)}>Batal</Button>
      <Button variant="solidDanger" disabled={busy} onClick={() => run(confirm === "unlist" ? onUnlist : onDelete)}>{CONFIRM[confirm].button}</Button>
    </>
  ) : !attach && (
    // di HP Simpan di atas, tombol hapus di bawah supaya tidak kepencet
    <div className="flex w-full flex-col-reverse gap-3 sm:flex-row sm:items-center">
      <div className="flex flex-wrap gap-2 sm:mr-auto">
        <Button variant="danger" size="sm" disabled={busy} onClick={() => setConfirm("unlist")}>Lepas dari cabang ini</Button>
        <Button variant="danger" size="sm" disabled={busy} onClick={() => setConfirm("remove")}>Hapus dari semua cabang</Button>
      </div>
      <div className="flex justify-end gap-2">
        <Button disabled={busy} onClick={onClose}>Batal</Button>
        <Button type="submit" variant="primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</Button>
      </div>
    </div>
  );

  return (
    <FormModal
      title={attach ? `Jual ${item.name} di ${branchName}` : `Ubah ${item.name}`}
      description={attach ? "Isi harganya di cabang ini." : `Harga dan status habis hanya untuk ${branchName}.`}
      width="36rem"
      busy={busy}
      error={error}
      onSubmit={submit}
      onClose={onClose}
      footer={footer || undefined}
    >
      {attach ? (
        <div className="flex items-center gap-3"><MenuThumb item={item} /><p className="font-semibold">{item.name} <span className="text-dash-muted">· {item.category}</span></p></div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
            <Field label="Nama menu" required error={errors.name}>
              {(props) => <input {...props} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} maxLength={80} className={inputClass} />}
            </Field>
            <Field label="Kategori" required error={errors.category}>
              {(props) => (
                <select {...props} value={values.category} onChange={(event) => setValues({ ...values, category: event.target.value })} className={inputClass}>
                  {MENU_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                </select>
              )}
            </Field>
          </div>
          <MenuPhotoField item={item} file={file} removed={photoRemoved} onPick={setFile} onRemove={() => setPhotoRemoved(true)} />
        </>
      )}
      <div className="grid items-end gap-4 sm:grid-cols-[11rem_1fr]">
        <Field label={`Harga di ${branchName}`} required error={errors.price}>
          {(props) => <input {...props} inputMode="numeric" placeholder="Contoh: 15000" value={values.price} onChange={(event) => setValues({ ...values, price: event.target.value })} className={inputClass} />}
        </Field>
        {!attach && (
          <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold">
            <input type="checkbox" checked={!values.available} onChange={(event) => setValues({ ...values, available: !event.target.checked })} className="size-4.5 accent-dash-danger" />
            Sedang habis di {branchName}
          </label>
        )}
      </div>
    </FormModal>
  );
}
