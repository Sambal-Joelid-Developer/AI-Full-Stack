BEGIN;

CREATE TABLE IF NOT EXISTS public.menu_items (
  id_menu_item bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  price_idr integer NOT NULL CHECK (price_idr >= 0),
  display_order integer NOT NULL CHECK (display_order > 0)
);

-- Salin daftar awal dari nota PSPT ke katalog yang dipakai semua cabang.
INSERT INTO public.menu_items (name, category, price_idr, display_order)
SELECT name,
       CASE
         WHEN name IN ('Nasi Putih', 'Nasi Daun Jeruk') THEN 'Nasi'
         WHEN name IN ('Terong Goreng', 'Pete', 'Jengkol', 'Jukut Goreng',
                       'Kol Goreng', 'Oseng Toge', 'Oseng Kangkung') THEN 'Sayur'
         WHEN name = 'Mie Goreng Joelid' THEN 'Mie'
         WHEN name IN ('Air Mineral', 'Jeruk (Es/Hangat)', 'Pink Lava',
                       'Es Teh Manis', 'Es Teh Tawar', 'Teh Tawar',
                       'Sarsaparilla Badak', 'Es Batu') THEN 'Minuman'
         ELSE 'Lauk'
       END,
       price_idr,
       display_order
FROM public.store_menu_items
WHERE id_store = 'cabang-tebet'
ORDER BY display_order
ON CONFLICT (name) DO NOTHING;

COMMIT;
