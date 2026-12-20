// Siapa yang menjawab percakapan WhatsApp. Nilainya sama dengan kolom mode di database.
export const CHAT_MODES = [
  { id: "ai", label: "AI aktif", hint: "AI menjawab pesan berikutnya dari data menu dan cabang." },
  { id: "menunggu", label: "Menunggu admin", hint: "AI diam. Pelanggan menunggu jawaban admin." },
  { id: "admin", label: "Admin aktif", hint: "AI diam selama admin menangani chat ini." },
];
