import { useState } from "react";
import Field, { inputClass } from "../../../components/dashboard/Field";
import FormModal from "../../../components/dashboard/FormModal";
import { checkPic } from "../../../utils/adminForms";

const EMPTY = { nama_lengkap: "", email: "", no_whatsapp: "", id_store: "", password: "" };

export default function PicFormModal({ branches, onSave, onClose }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const input = (name) => ({ value: values[name], onChange: (event) => setValues({ ...values, [name]: event.target.value }) });

  async function submit() {
    const found = checkPic(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setError(null);
    try {
      await onSave({
        nama_lengkap: values.nama_lengkap.trim(),
        email: values.email.trim(),
        no_whatsapp: values.no_whatsapp.trim(),
        id_store: values.id_store || null,
        password: values.password,
      });
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <FormModal title="Tambah PIC" description="PIC masuk dengan email dan kata sandi ini, lalu mengisi laporan cabangnya." busy={busy} error={error} onSubmit={submit} onClose={onClose}>
      <Field label="Nama lengkap" required error={errors.nama_lengkap}>
        {(props) => <input {...props} {...input("nama_lengkap")} autoComplete="off" maxLength={120} className={inputClass} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" required error={errors.email}>
          {(props) => <input {...props} {...input("email")} type="email" autoComplete="off" className={inputClass} />}
        </Field>
        <Field label="Nomor WhatsApp" required error={errors.no_whatsapp}>
          {(props) => <input {...props} {...input("no_whatsapp")} type="tel" inputMode="numeric" placeholder="08…" className={inputClass} />}
        </Field>
      </div>
      {/* branches sudah disaring halaman: cuma cabang yang belum punya PIC */}
      <Field label="Cabang" hint={branches.length ? "Boleh ditentukan nanti dari tabel." : "Semua cabang sudah punya PIC. Akun ini bisa dipasang nanti."}>
        {(props) => (
          <select {...props} {...input("id_store")} className={inputClass}>
            <option value="">Belum ditentukan</option>
            {branches.map(({ id_store, nama_cabang }) => <option key={id_store} value={id_store}>{nama_cabang}</option>)}
          </select>
        )}
      </Field>
      <Field label="Kata sandi sementara" required error={errors.password} hint="Minimal 8 karakter. Berikan ke PIC lewat chat pribadi, jangan di grup.">
        {(props) => <input {...props} {...input("password")} type="text" autoComplete="new-password" className={inputClass} />}
      </Field>
    </FormModal>
  );
}
