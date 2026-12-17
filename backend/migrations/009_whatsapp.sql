-- run this in neon postgresql editor to create the whatsapp inbox tables
-- Percakapan dan pesan WhatsApp untuk menu WhatsApp di halaman Admin.
-- Aman dijalankan ulang dan tidak mengubah tabel yang sudah ada.

CREATE TABLE IF NOT EXISTS wa_conversations (
  id_conversation UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Format internasional tanpa tanda +, contoh 6281234567890.
  nomor VARCHAR(20) NOT NULL,
  nama VARCHAR(120),
  -- Percakapan latihan, dibuat dari tombol simulasi selama nomor WhatsApp belum tersambung.
  simulasi BOOLEAN NOT NULL DEFAULT false,
  belum_dibaca INTEGER NOT NULL DEFAULT 0,
  selesai BOOLEAN NOT NULL DEFAULT false,
  -- Catatan internal admin, tidak pernah dikirim ke pelanggan.
  catatan TEXT,
  -- Pesan bebas cuma boleh dikirim sampai 24 jam setelah jam ini (aturan WhatsApp).
  pesan_masuk_terakhir TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (nomor, simulasi)
);

CREATE TABLE IF NOT EXISTS wa_messages (
  id_message BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_conversation UUID NOT NULL REFERENCES wa_conversations(id_conversation) ON DELETE CASCADE,
  arah VARCHAR(10) NOT NULL CHECK (arah IN ('masuk', 'keluar')),
  jenis VARCHAR(20) NOT NULL DEFAULT 'text',
  isi TEXT NOT NULL,
  status VARCHAR(20) NOT NULL
    CHECK (status IN ('received', 'simulated', 'sending', 'sent', 'delivered', 'read', 'failed')),
  alasan_gagal TEXT,
  -- Admin yang membalas. Kosong untuk pesan dari pelanggan.
  id_user UUID REFERENCES users(id_user) ON DELETE SET NULL,
  -- ID dari Meta. Dipakai supaya pesan yang dikirim ulang Meta tidak tercatat dua kali.
  wa_message_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS wa_messages_conversation_idx ON wa_messages (id_conversation, id_message);
