-- Mode tiap percakapan WhatsApp (dijawab AI, menunggu admin, atau dipegang admin)
-- dan tanda pesan yang ditulis AI. Aman dijalankan ulang, data lama tidak berubah.
ALTER TABLE public.wa_conversations
  ADD COLUMN IF NOT EXISTS mode varchar(10) NOT NULL DEFAULT 'ai' CHECK (mode IN ('ai', 'menunggu', 'admin'));

ALTER TABLE public.wa_messages
  ADD COLUMN IF NOT EXISTS dari_ai boolean NOT NULL DEFAULT false;
