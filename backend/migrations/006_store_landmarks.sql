BEGIN;

UPDATE public.stores AS stores
SET alamat = landmarks.alamat
FROM (VALUES
  ('cabang-cervino', 'Sebelum Apartemen Cervino, Jl. KH Abdullah Syafei'),
  ('cabang-kantin-graha-mandiri', 'Jl. Tebet Barat Dalam Raya, RT 04/RW 05'),
  ('cabang-rusun', 'Jl. Tebet Barat Dalam Raya, RT 14/RW 07')
) AS landmarks(id_store, alamat)
WHERE stores.id_store = landmarks.id_store;

COMMIT;
