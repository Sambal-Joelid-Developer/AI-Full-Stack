import { useState } from "react";
import { Store } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import Field, { inputClass } from "../../../components/dashboard/Field";
import FormModal from "../../../components/dashboard/FormModal";
import { checkBranch } from "../../../utils/adminForms";
import { apiAssetUrl } from "../../../utils/apiAsset";
import PhotoField from "./PhotoField";

// Pratinjau foto cabang, bentuknya mendatar seperti di kartu cabang website.
function BranchThumb({ branch, src }) {
  const photo = src === undefined ? apiAssetUrl(branch?.image_url) : src;
  if (photo) return <img src={photo} alt="" className="h-18 w-24 shrink-0 rounded-xl object-cover shadow-sm" />;
  return (
    <span aria-hidden="true" className="grid h-18 w-24 shrink-0 place-items-center rounded-xl bg-dash-head text-dash-muted">
      <Store className="size-6" />
    </span>
  );
}

// Tambah cabang kalau branch kosong, ubah cabang kalau diisi.
export default function BranchFormModal({ branch, onSave, onDelete, onClose }) {
  const [values, setValues] = useState({
    nama_cabang: branch?.nama_cabang ?? "",
    alamat: branch?.alamat ?? "",
    maps_url: branch?.maps_url ?? "",
    gofood_url: branch?.gofood_url ?? "",
  });
  const [file, setFile] = useState(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const hasPic = Boolean(branch?.jumlah_pic);

  const input = (name) => ({ value: values[name], onChange: (event) => setValues({ ...values, [name]: event.target.value }) });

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
    const found = checkBranch(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    run(() => onSave({
      nama_cabang: values.nama_cabang.trim(),
      alamat: values.alamat.trim(),
      maps_url: values.maps_url.trim() || null,
      gofood_url: values.gofood_url.trim() || null,
      file,
      photoRemoved,
    }));
  }

  let footer;
  if (branch && confirmDelete) {
    footer = (
      <>
        <p className="mr-auto text-sm text-pill-red">
          Hapus {branch.nama_cabang}? Kalau cabang ini sudah punya laporan, cabangnya hanya disembunyikan dan laporannya tetap tersimpan.
        </p>
        <Button disabled={busy} onClick={() => setConfirmDelete(false)}>Batal</Button>
        <Button variant="solidDanger" disabled={busy} onClick={() => run(onDelete)}>Ya, hapus cabang</Button>
      </>
    );
  } else if (branch) {
    // di HP Simpan di atas, tombol hapus di bawah supaya tidak kepencet
    footer = (
      <div className="flex w-full flex-col-reverse gap-3 sm:flex-row sm:items-center">
        <div className="grid gap-1 sm:mr-auto">
          <Button variant="danger" size="sm" disabled={busy || hasPic} onClick={() => setConfirmDelete(true)} className="w-fit">Hapus cabang</Button>
          {hasPic && <p className="text-xs text-dash-muted">Hapus atau pindahkan PIC cabang ini dulu.</p>}
        </div>
        <div className="flex justify-end gap-2">
          <Button disabled={busy} onClick={onClose}>Batal</Button>
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</Button>
        </div>
      </div>
    );
  }

  return (
    <FormModal
      title={branch ? `Ubah ${branch.nama_cabang}` : "Tambah Cabang"}
      description="Data ini tampil di halaman depan website untuk pelanggan."
      width="36rem"
      busy={busy}
      error={error}
      onSubmit={submit}
      onClose={onClose}
      footer={footer}
    >
      <Field label="Nama cabang" required error={errors.nama_cabang}>
        {(props) => <input {...props} {...input("nama_cabang")} maxLength={100} placeholder="Contoh: Kalibata" className={inputClass} />}
      </Field>
      <Field label="Alamat" required error={errors.alamat}>
        {(props) => <textarea {...props} {...input("alamat")} rows={3} maxLength={300} className={`${inputClass} py-2.5`} />}
      </Field>
      <PhotoField
        label="Foto cabang"
        hint="Foto tampak depan warung. Dikecilkan otomatis sebelum diunggah."
        hasPhoto={Boolean(branch?.id_image)}
        file={file}
        removed={photoRemoved}
        onPick={setFile}
        onRemove={() => setPhotoRemoved(true)}
        renderPreview={(src) => <BranchThumb branch={branch} src={src} />}
      />
      <Field label="Link Google Maps" error={errors.maps_url} hint="Boleh dikosongkan. Salin dari tombol Bagikan di Google Maps.">
        {(props) => <input {...props} {...input("maps_url")} type="url" inputMode="url" placeholder="https://maps.app.goo.gl/…" className={inputClass} />}
      </Field>
      <Field label="Link GoFood" error={errors.gofood_url} hint="Boleh dikosongkan. Buka toko cabang ini di aplikasi GoFood, ketuk Bagikan, lalu salin link-nya.">
        {(props) => <input {...props} {...input("gofood_url")} type="url" inputMode="url" placeholder="https://gofood.co.id/…" className={inputClass} />}
      </Field>
    </FormModal>
  );
}
