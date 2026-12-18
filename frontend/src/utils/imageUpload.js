// Foto dari HP bisa beberapa MB. Sebelum diunggah, foto dikecilkan di browser jadi WebP (maks 800 px),
// supaya muat di batas server 300 KB dan cepat dibuka pelanggan. Kalau masih kebesaran, dicoba lebih kecil lagi.
const MAX_BYTES = 300 * 1024;
const ATTEMPTS = [[800, 0.82], [800, 0.7], [640, 0.65], [480, 0.6]];

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

export async function shrinkImage(file) {
  if (!file?.type?.startsWith("image/")) throw new Error("Pilih file foto (JPG, PNG, atau WebP).");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Foto tidak bisa dibaca. Coba foto lain.");
  });

  try {
    for (const [maxSide, quality] of ATTEMPTS) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      // Safari lama belum bisa membuat WebP; hasilnya PNG, jadi dicoba JPEG sebagai cadangan.
      let blob = await toBlob(canvas, "image/webp", quality);
      if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", quality);
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
  } finally {
    bitmap.close?.();
  }
  throw new Error("Foto terlalu besar meski sudah dikecilkan. Coba foto lain.");
}
