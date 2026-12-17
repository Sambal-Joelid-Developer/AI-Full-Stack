-- run this in neon postgresql editor to create the daily_reports table
-- Laporan harian PIC. Satu cabang cuma punya satu laporan per tanggal operasional.
-- Aman dijalankan ulang dan tidak mengubah tabel yang sudah ada.

CREATE TABLE IF NOT EXISTS daily_reports (
  id_report UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_store VARCHAR(50) NOT NULL REFERENCES stores(id_store),
  tanggal DATE NOT NULL,
  -- PIC yang terakhir mengisi.
  id_user UUID REFERENCES users(id_user) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'submitted', 'needs_revision')),
  -- Isi keempat langkah: Buka Toko, Kiriman, dan Closing.
  isi JSONB NOT NULL,
  -- Naik tiap kali disimpan, supaya isian dari dua perangkat tidak saling menimpa.
  versi INTEGER NOT NULL DEFAULT 1,
  -- Dihitung server saat laporan dikirim. Kosong selama laporan belum pernah dikirim.
  jumlah_pesanan INTEGER,
  pemasukan_langsung BIGINT,
  pemasukan_ojol BIGINT,
  pengeluaran BIGINT,
  catatan_revisi TEXT,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id_store, tanggal)
);
