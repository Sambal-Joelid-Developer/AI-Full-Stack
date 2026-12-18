import { useState } from "react";
import Field, { inputClass } from "../../../components/dashboard/Field";
import FormModal from "../../../components/dashboard/FormModal";
import { checkBranch } from "../../../utils/adminForms";

// Tambah cabang kalau branch kosong, ubah cabang kalau diisi.
export default function BranchFormModal({ branch, onSave, onClose }) {
  const [values, setValues] = useState({
    nama_cabang: branch?.nama_cabang ?? "", alamat: branch?.alamat ?? "", maps_url: branch?.maps_url ?? "",
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const input = (name) => ({ value: values[name], onChange: (event) => setValues({ ...values, [name]: event.target.value }) });

  async function submit() {
    const found = checkBranch(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setError(null);
    try {
      await onSave({ nama_cabang: values.nama_cabang.trim(), alamat: values.alamat.trim(), maps_url: values.maps_url.trim() || null });
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <FormModal
      title={branch ? `Ubah ${branch.nama_cabang}` : "Tambah Cabang"}
      description="Data ini tampil di halaman depan website untuk pelanggan."
      busy={busy}
      error={error}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Nama cabang" required error={errors.nama_cabang}>
        {(props) => <input {...props} {...input("nama_cabang")} maxLength={100} placeholder="Contoh: Kalibata" className={inputClass} />}
      </Field>
      <Field label="Alamat" required error={errors.alamat}>
        {(props) => <textarea {...props} {...input("alamat")} rows={3} maxLength={300} className={`${inputClass} py-2.5`} />}
      </Field>
      <Field label="Link Google Maps" error={errors.maps_url} hint="Boleh dikosongkan. Salin dari tombol Bagikan di Google Maps.">
        {(props) => <input {...props} {...input("maps_url")} type="url" inputMode="url" placeholder="https://maps.app.goo.gl/…" className={inputClass} />}
      </Field>
    </FormModal>
  );
}
