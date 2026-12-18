import { useEffect, useRef, useState } from "react";
import Field from "../../../components/dashboard/Field";

// Pilih foto baru untuk menu atau cabang. Pratinjaunya langsung tampil; fotonya baru dikecilkan & diunggah saat Simpan.
// renderPreview(src): src undefined = foto yang sekarang, null = tanpa foto, string = pratinjau foto baru.
export default function PhotoField({ label, hint, hasPhoto, file, removed, onPick, onRemove, renderPreview }) {
  const [preview, setPreview] = useState(null);
  const previewRef = useRef(null);

  // alamat pratinjau dilepas lagi saat form ditutup supaya memori HP tidak penuh
  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  function pick(event) {
    const next = event.target.files?.[0] ?? null;
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next ? URL.createObjectURL(next) : null;
    setPreview(previewRef.current);
    onPick(next);
  }

  let shown;
  if (file) shown = preview;
  else if (removed) shown = null;

  return (
    <div className="flex items-center gap-4">
      {renderPreview(shown)}
      <Field label={label} className="flex-1" hint={hint}>
        {/* tombol bawaan browser berbahasa Inggris ("Choose File"), jadi diganti label sendiri */}
        {(props) => (
          <div className="flex min-w-0 items-center gap-3">
            <input {...props} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="peer sr-only" />
            <label htmlFor={props.id} className="inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-lg bg-pill-green-bg px-3.5 text-[13px] font-bold text-pill-green hover:brightness-95 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-dash-focus">
              {hasPhoto || file ? "Ganti foto" : "Pilih foto"}
            </label>
            {file && <span className="truncate text-[13px] text-dash-muted">{file.name}</span>}
            {hasPhoto && !file && !removed && onRemove && (
              <button type="button" onClick={onRemove} className="min-h-10 text-[13px] font-semibold text-pill-red underline-offset-2 hover:underline">Hapus foto</button>
            )}
          </div>
        )}
      </Field>
    </div>
  );
}
