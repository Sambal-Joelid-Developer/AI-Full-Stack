-- run this in neon postgresql editor to create the stores and users tables

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS stores (
  id_store VARCHAR(50) PRIMARY KEY,
  nama_cabang VARCHAR(100) NOT NULL,
  alamat TEXT
);

INSERT INTO stores (id_store, nama_cabang, alamat) VALUES
  ('cabang-tebet', 'Cabang Tebet (PSPT)', 'Samping Pasar PSPT, Tebet, Jakarta Selatan'),
  ('cabang-2', 'Cabang 2', 'Jakarta'),
  ('cabang-3', 'Cabang 3', 'Jakarta'),
  ('cabang-4', 'Cabang 4', 'Jakarta'),
  ('cabang-5', 'Cabang 5', 'Jakarta'),
  ('cabang-6', 'Cabang 6', 'Jakarta')
ON CONFLICT (id_store) DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
  id_user UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_lengkap VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  no_whatsapp VARCHAR(25) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'pic_cabang', 'admin_pusat')),
  id_store VARCHAR(50) REFERENCES stores(id_store) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);