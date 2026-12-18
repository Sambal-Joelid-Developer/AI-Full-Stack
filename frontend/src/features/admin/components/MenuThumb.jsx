import { useEffect, useRef, useState } from "react";
import Field from "../../../components/dashboard/Field";
import { CATEGORY_EMOJI, dishPhoto } from "../../../data/menuPhotos";

// Foto bulat kecil seperti di website; kalau belum ada foto, ikon kategori.
export default function MenuThumb({ item, src, className = "size-11" }) {
  const photo = src === undefined ? dishPhoto(item) : src;
  if (photo) return <img src={photo} alt="" loading="lazy" className={`${className} shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm`} />;
  return (
    <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-full bg-dash-head text-lg`}>
      {CATEGORY_EMOJI[item?.category] ?? "🍽️"}
    </span>
  );
}

// Pilih foto baru. Pratinjaunya langsung tampil; fotonya baru dikecilkan & diunggah saat Simpan.
export function MenuPhotoField({ item, file, removed, onPick, onRemove }) {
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
      <MenuThumb item={item} src={shown} className="size-16" />
      <Field label="Foto menu" className="flex-1" hint="Dikecilkan otomatis sebelum diunggah. Foto berlaku di semua cabang.">
        {/* tombol bawaan browser berbahasa Inggris ("Choose File"), jadi diganti label sendiri */}
        {(props) => (
          <div className="flex min-w-0 items-center gap-3">
            <input {...props} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="peer sr-only" />
            <label htmlFor={props.id} className="inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-lg bg-pill-green-bg px-3.5 text-[13px] font-bold text-pill-green hover:brightness-95 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-dash-focus">
              {item?.id_image || file ? "Ganti foto" : "Pilih foto"}
            </label>
            {file && <span className="truncate text-[13px] text-dash-muted">{file.name}</span>}
          </div>
        )}
      </Field>
      {item?.id_image && !file && !removed && (
        <button type="button" onClick={onRemove} className="text-[13px] font-semibold text-pill-red underline-offset-2 hover:underline">Hapus foto</button>
      )}
    </div>
  );
}
