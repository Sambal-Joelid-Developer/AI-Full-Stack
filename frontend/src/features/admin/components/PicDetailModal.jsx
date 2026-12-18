import { useState } from "react";
import Button from "../../../components/dashboard/Button";
import Field, { inputClass } from "../../../components/dashboard/Field";
import FormModal from "../../../components/dashboard/FormModal";
import { checkPassword } from "../../../utils/adminForms";
import { formatPhone, whatsappLink } from "../../../utils/phone";
import { PicStatus } from "./PicTable";

export default function PicDetailModal({ pic, onChangePassword, onToggleStatus, onDelete, onClose }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const active = pic.status === "active";

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  function changePassword() {
    const found = checkPassword(password);
    setPasswordError(found);
    if (found) return;
    run(async () => {
      await onChangePassword(password);
      setPassword("");
    });
  }

  return (
    <FormModal
      title={pic.nama_lengkap}
      description={pic.nama_cabang ? `PIC Cabang ${pic.nama_cabang}` : "Belum ditempatkan di cabang"}
      error={error}
      onSubmit={changePassword}
      onClose={onClose}
      footer={confirmDelete ? (
        <>
          <p className="mr-auto text-sm text-pill-red">Hapus akun {pic.nama_lengkap}? Laporan yang sudah dikirim tetap tersimpan.</p>
          <Button disabled={busy} onClick={() => setConfirmDelete(false)}>Batal</Button>
          <Button variant="danger" disabled={busy} onClick={() => run(onDelete)}>Ya, hapus akun</Button>
        </>
      ) : (
        <>
          <Button variant={active ? "danger" : "green"} disabled={busy} onClick={() => run(onToggleStatus)} className="mr-auto">
            {active ? "Nonaktifkan akun" : "Aktifkan lagi"}
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => setConfirmDelete(true)}>Hapus akun</Button>
          <Button disabled={busy} onClick={onClose}>Tutup</Button>
        </>
      )}
    >
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-dash-muted">Email</dt><dd className="font-semibold break-all">{pic.email}</dd></div>
        <div>
          <dt className="text-dash-muted">WhatsApp</dt>
          <dd><a href={whatsappLink(pic.no_whatsapp, "")} target="_blank" rel="noopener noreferrer" className="font-semibold text-dash-green underline-offset-2 hover:underline">{formatPhone(pic.no_whatsapp)}</a></dd>
        </div>
        <div><dt className="text-dash-muted">Status</dt><dd className="mt-1"><PicStatus status={pic.status} /></dd></div>
      </dl>
      {!active && <p className="rounded-xl bg-pill-red-bg px-3.5 py-2.5 text-sm text-pill-red">Akun nonaktif tidak bisa masuk ke aplikasi.</p>}
      <div className="grid gap-3 border-t border-dash-line pt-4">
        <Field label="Kata sandi baru" error={passwordError} hint="Minimal 8 karakter. Kirim ke PIC lewat chat pribadi.">
          {(props) => <input {...props} type="text" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />}
        </Field>
        <Button type="submit" variant="primary" disabled={busy} className="justify-self-start">Ganti kata sandi</Button>
      </div>
    </FormModal>
  );
}
