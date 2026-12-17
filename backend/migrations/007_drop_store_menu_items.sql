BEGIN;

DO $$
BEGIN
  IF to_regclass('public.store_menu_items') IS NULL THEN
    RETURN;
  END IF;

  LOCK TABLE public.store_menu_items IN ACCESS EXCLUSIVE MODE;
  LOCK TABLE public.menu_items IN SHARE MODE;

  -- Hentikan migrasi jika tabel lama masih menyimpan data yang belum disalin.
  IF EXISTS (
    SELECT 1
    FROM public.store_menu_items AS old
    WHERE old.id_store <> 'cabang-tebet'
       OR NOT EXISTS (
         SELECT 1
         FROM public.menu_items AS catalog
         WHERE catalog.name = old.name
           AND catalog.price_idr = old.price_idr
           AND catalog.display_order = old.display_order
       )
  ) THEN
    RAISE EXCEPTION 'Tabel store_menu_items masih berisi data yang belum cocok dengan katalog bersama';
  END IF;

  DROP TABLE public.store_menu_items RESTRICT;
END;
$$;

COMMIT;
