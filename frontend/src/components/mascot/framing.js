// Ukuran bingkai kamera maskot (satuan model, telapak kaki di y = 0).
// Dipisah dari kode three.js supaya komponen React bisa menghitung posisi tanpa ikut memuat three.js.
//  - full : seluruh badan, ada ruang di bawah untuk kaki yang menjuntai saat duduk dan di atas untuk loncat kecil
//  - peek : mengintip dari balik tepi (kartu/layar); bagian di bawah garis tepi dipotong
//  - stage: layar penuh untuk animasi pembuka, lihat stageBounds()

export const MASCOT_FRAMES = {
  full: { minY: -0.4, maxY: 2.65 },
  peek: { minY: 0.8, maxY: 2.3, edge: 0.9 },
};

// Maskot setinggi stageHeight (pecahan tinggi layar), sedikit di atas tengah
export function stageBounds(stageHeight) {
  const visible = 2.2 / stageHeight;
  const center = 1.1 - visible * 0.06;
  return { minY: center - visible / 2, maxY: center + visible / 2 };
}

// Posisi garis tanah (full) atau garis tepi (peek) dari bawah kanvas, dalam pecahan tinggi kanvas
export function baselineFraction(framing) {
  const frame = MASCOT_FRAMES[framing];
  const line = framing === "peek" ? frame.edge : 0;
  return (line - frame.minY) / (frame.maxY - frame.minY);
}
