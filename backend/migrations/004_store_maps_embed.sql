BEGIN;

ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS maps_embed_url text;

UPDATE public.stores AS stores
SET maps_embed_url = locations.embed_url
FROM (VALUES
  ('cabang-cervino', 'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s15831017493273245970'),
  ('cabang-kantin-graha-mandiri', 'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s1989918815225069403'),
  ('cabang-rusun', 'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s14996812036494841679'),
  ('cabang-tebet', 'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s14552147832634921262')
) AS locations(id_store, embed_url)
WHERE stores.id_store = locations.id_store
  AND stores.maps_embed_url IS NULL;

COMMIT;
