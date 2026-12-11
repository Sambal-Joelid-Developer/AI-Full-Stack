BEGIN;

CREATE TABLE IF NOT EXISTS public.store_menu_items (
  id_menu_item bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_store varchar(50) NOT NULL REFERENCES public.stores(id_store),
  name text NOT NULL,
  price_idr integer NOT NULL CHECK (price_idr >= 0),
  display_order integer NOT NULL CHECK (display_order > 0),
  UNIQUE (id_store, name)
);

-- Harga dari nota pembayaran cabang PSPT, sesuai urutan pada nota.
INSERT INTO public.store_menu_items (id_store, name, price_idr, display_order) VALUES
  ('cabang-tebet', 'Nasi Putih', 5000, 1),
  ('cabang-tebet', 'Nasi Daun Jeruk', 10000, 2),
  ('cabang-tebet', 'Ayam', 20000, 3),
  ('cabang-tebet', 'Nila', 20000, 4),
  ('cabang-tebet', 'Lele', 15000, 5),
  ('cabang-tebet', 'Bandeng Presto', 18000, 6),
  ('cabang-tebet', 'Telur Dadar', 8000, 7),
  ('cabang-tebet', 'Tahu', 2000, 8),
  ('cabang-tebet', 'Tempe', 2000, 9),
  ('cabang-tebet', 'Peda', 10000, 10),
  ('cabang-tebet', 'Cumi', 5000, 11),
  ('cabang-tebet', 'Ikan Sepat', 5000, 12),
  ('cabang-tebet', 'Ikan Belah', 5000, 13),
  ('cabang-tebet', 'Ikan Jambal', 5000, 14),
  ('cabang-tebet', 'Terong Goreng', 5000, 15),
  ('cabang-tebet', 'Pete', 10000, 16),
  ('cabang-tebet', 'Jengkol', 5000, 17),
  ('cabang-tebet', 'Kulit', 5000, 18),
  ('cabang-tebet', 'Ceker Boneless', 8000, 19),
  ('cabang-tebet', 'Ati', 5000, 20),
  ('cabang-tebet', 'Usus', 5000, 21),
  ('cabang-tebet', 'Jukut Goreng', 10000, 22),
  ('cabang-tebet', 'Kol Goreng', 5000, 23),
  ('cabang-tebet', 'Oseng Toge', 10000, 24),
  ('cabang-tebet', 'Oseng Kangkung', 10000, 25),
  ('cabang-tebet', 'Mie Goreng Joelid', 17500, 26),
  ('cabang-tebet', 'Air Mineral', 5000, 27),
  ('cabang-tebet', 'Jeruk (Es/Hangat)', 15000, 28),
  ('cabang-tebet', 'Pink Lava', 10000, 29),
  ('cabang-tebet', 'Es Teh Manis', 8000, 30),
  ('cabang-tebet', 'Es Teh Tawar', 3000, 31),
  ('cabang-tebet', 'Teh Tawar', 2000, 32),
  ('cabang-tebet', 'Sarsaparilla Badak', 15000, 33),
  ('cabang-tebet', 'Es Batu', 2000, 34)
ON CONFLICT (id_store, name) DO NOTHING;

COMMIT;
