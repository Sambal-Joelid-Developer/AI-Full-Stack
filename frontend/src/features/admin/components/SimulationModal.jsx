import { useState } from "react";
import Field, { inputClass } from "../../../components/dashboard/Field";
import FormModal from "../../../components/dashboard/FormModal";
import { checkSimulation } from "../../../utils/adminForms";

export default function SimulationModal({ onSend, onClose }) {
  const [values, setValues] = useState({ nama: "", no_whatsapp: "", isi: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const input = (name) => ({ value: values[name], onChange: (event) => setValues({ ...values, [name]: event.target.value }) });

  async function submit() {
    const found = checkSimulation(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setError(null);
    try {
      await onSend({ nama: values.nama.trim(), no_whatsapp: values.no_whatsapp.trim(), isi: values.isi.trim() });
    } catch (sendError) {
      setError(sendError.message);
      setBusy(false);
    }
  }

  return (
    <FormModal
      title="Simulasikan pesan masuk"
      description="Pesan ini pura-pura datang dari pelanggan, supaya inbox bisa dicoba sebelum nomor WhatsApp tersambung."
      submitLabel="Kirim pesan"
      busy={busy}
      error={error}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama pelanggan" required error={errors.nama}>
          {(props) => <input {...props} {...input("nama")} maxLength={120} className={inputClass} />}
        </Field>
        <Field label="Nomor WhatsApp" required error={errors.no_whatsapp}>
          {(props) => <input {...props} {...input("no_whatsapp")} type="tel" inputMode="numeric" placeholder="08…" className={inputClass} />}
        </Field>
      </div>
      <Field label="Isi pesan" required error={errors.isi}>
        {(props) => <textarea {...props} {...input("isi")} rows={3} maxLength={4096} className={`${inputClass} py-2.5`} />}
      </Field>
    </FormModal>
  );
}
