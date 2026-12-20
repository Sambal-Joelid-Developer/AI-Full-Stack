// Nomor disimpan dengan dua cara: 08xx (akun) dan 628xx (WhatsApp). Keduanya diubah ke 628xx dulu.
export function toInternational(phone = "") {
  const digits = String(phone).replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

// WhatsApp kadang menyamarkan nomor pelanggan. Bentuknya 123@lid, jadi tidak bisa ditelepon atau dibuka di wa.me.
export const isHiddenPhone = (phone) => String(phone ?? "").endsWith("@lid");

// 6281234567890 menjadi +62 812-3456-7890.
export function formatPhone(phone) {
  if (isHiddenPhone(phone)) return "Nomor disamarkan";
  const digits = toInternational(phone);
  if (!digits.startsWith("62")) return digits;
  const local = digits.slice(2);
  return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`.replace(/-$/, "");
}

// Membuka WhatsApp di HP atau laptop admin dengan pesan yang sudah terisi.
export function whatsappLink(phone, text) {
  return `https://wa.me/${toInternational(phone)}?text=${encodeURIComponent(text)}`;
}

// Nama kontak WhatsApp, atau nomornya kalau pelanggan tidak memasang nama.
export function contactName({ name, phone }) {
  return name || formatPhone(phone);
}
