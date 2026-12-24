// Hasil uji dari tim AI pada data Cabang Cervino (laporan evaluasi Oktober 2026).
// Angkanya disalin apa adanya, halaman tidak menghitung ulang. Kosongkan models kalau belum ada hasil uji.
export const FORECAST_EVALUATION = {
  source: "Uji tim AI pada catatan harian Cabang Cervino, Oktober 2026.",
  models: [
    { id: "ensemble-v2", name: "Model AI (ensemble v2)", mae: 5.085, wape: 0.259, usedFor: "prediksi Cervino", isAiModel: true },
    { id: "rata-rata-28", name: "Rata-rata 28 hari", mae: 5.187, wape: 0.264, usedFor: "rekomendasi kiriman" },
  ],
};
