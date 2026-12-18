-- Satu cabang cuma boleh punya satu akun PIC (aktif maupun nonaktif).
-- Kalau di database sudah ada cabang dengan dua PIC, migrasi berhenti dan menyebut cabangnya,
-- supaya admin memilih dulu PIC mana yang dipindah atau dihapus. Aman dijalankan ulang.
BEGIN;

DO $$
DECLARE
  dobel text;
BEGIN
  SELECT string_agg(id_store, ', ') INTO dobel
  FROM (
    SELECT id_store FROM public.users
    WHERE role = 'pic_cabang' AND id_store IS NOT NULL
    GROUP BY id_store HAVING COUNT(*) > 1
  ) AS cabang;

  IF dobel IS NOT NULL THEN
    RAISE EXCEPTION 'Cabang berikut punya lebih dari satu PIC: %. Pindahkan atau hapus salah satunya dulu.', dobel;
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS users_one_pic_per_store
  ON public.users (id_store)
  WHERE role = 'pic_cabang' AND id_store IS NOT NULL;

COMMIT;
