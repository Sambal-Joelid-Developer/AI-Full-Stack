-- Menu per cabang: nama, kategori, dan foto tetap satu katalog (menu_items),
-- tapi tiap cabang memilih menu yang dijual, harganya sendiri, dan status habis/tersedia (store_menu).
-- Kolom menu_items.price_idr dibiarkan supaya data lama tidak hilang; tampilan memakai harga per cabang.
-- Aman dijalankan ulang: isi awal hanya diisi kalau store_menu masih kosong.
BEGIN;

ALTER TABLE public.menu_items
  ADD COLUMN IF NOT EXISTS id_image uuid REFERENCES public.images(id_image) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.store_menu (
  id_store varchar(50) NOT NULL REFERENCES public.stores(id_store) ON DELETE CASCADE,
  id_menu_item bigint NOT NULL REFERENCES public.menu_items(id_menu_item) ON DELETE CASCADE,
  price_idr integer NOT NULL CHECK (price_idr >= 0),
  is_available boolean NOT NULL DEFAULT true,
  PRIMARY KEY (id_store, id_menu_item)
);

-- Isi awal: semua cabang yang tampil di website menjual semua menu katalog dengan harga sekarang.
INSERT INTO public.store_menu (id_store, id_menu_item, price_idr)
SELECT s.id_store, m.id_menu_item, m.price_idr
FROM public.stores AS s
CROSS JOIN public.menu_items AS m
WHERE s.is_listed
  AND NOT EXISTS (SELECT 1 FROM public.store_menu)
ON CONFLICT DO NOTHING;

COMMIT;
