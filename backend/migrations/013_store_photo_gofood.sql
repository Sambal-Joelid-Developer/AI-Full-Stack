-- Foto cabang dan link GoFood untuk kartu cabang di website.
-- Foto disimpan di tabel images (migrasi 011); kalau fotonya terhapus, cabang kembali tanpa foto.
-- Aman dijalankan ulang.

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS id_image uuid REFERENCES public.images(id_image) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS gofood_url text;
