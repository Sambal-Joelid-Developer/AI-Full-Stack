import { CATEGORY_EMOJI, dishPhoto } from "../../../data/menuPhotos";
import PhotoField from "./PhotoField";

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

export function MenuPhotoField({ item, file, removed, onPick, onRemove }) {
  return (
    <PhotoField
      label="Foto menu"
      hint="Dikecilkan otomatis sebelum diunggah. Foto berlaku di semua cabang."
      hasPhoto={Boolean(item?.id_image)}
      file={file}
      removed={removed}
      onPick={onPick}
      onRemove={onRemove}
      renderPreview={(src) => <MenuThumb item={item} src={src} className="size-16" />}
    />
  );
}
