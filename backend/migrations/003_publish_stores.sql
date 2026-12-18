BEGIN;

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS maps_url text,
  ADD COLUMN IF NOT EXISTS is_listed boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS display_order integer;

-- Pertahankan baris lama karena akun PIC bisa merujuk ke ID tersebut.
UPDATE public.stores
SET is_listed = false
WHERE id_store IN ('cabang-2', 'cabang-3', 'cabang-4', 'cabang-5', 'cabang-6');

-- PSPT memakai ID lama agar menu dan akun terkait tetap merujuk ke cabang yang sama.
INSERT INTO public.stores (id_store, nama_cabang, maps_url, is_listed, display_order)
VALUES
  ('cabang-cervino', 'Cervino', 'https://maps.app.goo.gl/6TrFspJ2yTqvin5q7', true, 1),
  ('cabang-kantin-graha-mandiri', 'Sambal Joelid 2 Central Kitchen', 'https://maps.app.goo.gl/t58KMXPM83W7J6Bm8', true, 2),
  ('cabang-rusun', 'Rusun', 'https://maps.app.goo.gl/Syo5uAK58NcusHzi8', true, 3),
  ('cabang-tebet', 'PSPT', 'https://maps.app.goo.gl/f3vctyjGy3egKk4ZA', true, 4)
ON CONFLICT (id_store) DO UPDATE
SET nama_cabang = EXCLUDED.nama_cabang,
    maps_url = EXCLUDED.maps_url,
    is_listed = EXCLUDED.is_listed,
    display_order = EXCLUDED.display_order;

COMMIT;
