-- Foto menu dan foto cabang yang diunggah admin. Disimpan di database karena server di Vercel
-- tidak punya folder yang awet untuk file upload. Foto sudah dikecilkan di browser (WebP, maks ~300 KB).
-- Aman dijalankan ulang.
BEGIN;

CREATE TABLE IF NOT EXISTS public.images (
  id_image uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mime text NOT NULL CHECK (mime IN ('image/webp', 'image/jpeg', 'image/png')),
  data bytea NOT NULL,
  size integer NOT NULL CHECK (size > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
