const rupiah = (value) => `Rp${new Intl.NumberFormat('id-ID').format(value)}`;
const groupBy = (rows, getKey) => {
  const groups = new Map();
  for (const row of rows) groups.set(getKey(row), [...(groups.get(getKey(row)) ?? []), row]);
  return groups;
};

// "Lele: Rp17.000 (semua cabang)", atau dirinci per cabang kalau harganya beda. Diringkas supaya hemat jatah AI.
const describeItem = (rows, branchCount) => {
  const available = rows.filter((row) => row.available);
  const soldOut = rows.filter((row) => !row.available).map(({ branch }) => branch);
  const prices = [...groupBy(available, ({ price }) => price)].map(([price, sold]) => (
    `${rupiah(price)} (${sold.length === branchCount ? 'semua cabang' : sold.map(({ branch }) => branch).join(', ')})`
  ));
  if (soldOut.length) prices.push(`habis di ${soldOut.join(', ')}`);
  return `- ${rows[0].name} [${rows[0].category}]: ${prices.join('; ')}`;
};

// Semua yang boleh diketahui AI. Kalau tidak ada di sini, AI harus menyerahkan ke admin.
export const buildFacts = (stores, menu) => {
  const branches = stores.map(({ nama_cabang, alamat, gofood_url, maps_url }) => (
    `- ${nama_cabang}: ${alamat}. GoFood: ${gofood_url ?? 'belum ada'}. Peta: ${maps_url ?? 'belum ada'}`
  ));
  const items = [...groupBy(menu, ({ id }) => id).values()].map((rows) => describeItem(rows, stores.length));
  return {
    text: `CABANG\n${branches.join('\n')}\n\nMENU (cabang yang tidak disebut berarti tidak menjual)\n${items.join('\n')}`,
    prices: new Set(menu.map(({ price }) => price)),
    links: stores.flatMap(({ nama_cabang, gofood_url, maps_url }) => (
      [gofood_url, maps_url].filter(Boolean).map((url) => ({ url, branch: nama_cabang.toLowerCase() }))
    )),
  };
};

const PHONE = /(?:\+?62|\b0)[\s.-]?8\d{1,2}[\s.-]?\d{2,4}[\s.-]?\d{2,5}/;
const PERSONAL = [
  PHONE,
  /\S+@\S+\.\S+/,
  /\b(?:nama|alamat|rumah)(?:ku|\s+(?:saya|aku|gue|gw|penerima|pengirim|lengkap))\b/i,
  /\b(?:nama|alamat)\s*:/i,
  /\batas nama\b/i,
  /\b(?:rt|rw)\b\.?\s*\d/i,
  /\b(?:jl|jln|jalan|gang|gg|komplek|perumahan)\b.*\b(?:no|nomor|blok)\b\.?\s*\w*\d/i,
];
// Pesan seperti ini tidak boleh dikirim ke layanan AI, jadi langsung dipegang admin.
export const hasPersonalData = (text) => PERSONAL.some((pattern) => pattern.test(text));

const HUMAN = /\b(?:bicara|ngomong|ngobrol|chat|hubung\w*|sambung\w*|panggil\w*|minta|mau|butuh)\b.{0,25}\b(?:admin|cs|manusia|operator|staf|orang (?:asli|langsung))\b/i;
export const wantsHuman = (text) => HUMAN.test(text);

// Nama profil WhatsApp kadang ikut diketik di pesan. Kata yang juga nama menu atau cabang dibiarkan.
export const hideName = (text, name, facts) => {
  const known = facts.text.toLowerCase();
  return (name ?? '').split(/\s+/)
    .filter((word) => /^\p{L}{3,}$/u.test(word) && !known.includes(word.toLowerCase()))
    .reduce((result, word) => result.replace(new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, 'giu'), 'pelanggan'), text);
};

const getAmounts = (text) => [
  ...[...text.matchAll(/rp\.?\s*(\d[\d.]*)/gi)].map(([, value]) => value),
  ...[...text.matchAll(/\b\d{1,3}(?:\.\d{3})+\b/g)].map(([value]) => value),
  ...[...text.matchAll(/\b(\d+)\s*(?:rb|ribu|k)\b/gi)].map(([, value]) => `${value}000`),
].map((value) => Number(value.replaceAll('.', '')));
const getLinks = (text) => (text.match(/(?:https?:\/\/|www\.)\S+/gi) ?? []).map((link) => link.replace(/[.,;:!?)\]*_]+$/, ''));
const HOURS = /\b(?:jam|pukul)\s*\d{1,2}\b|\b\d{1,2}[.:]\d{2}\b(?!\.?\d)/i;

// Link harus milik cabang yang disebut di jawaban, supaya pelanggan tidak salah pesan ke cabang lain.
const isKnownLink = (link, text, links) => links.some(({ url, branch }) => url === link && text.toLowerCase().includes(branch));

// AI kadang mengarang. Harga dan link harus sama persis dengan data kita. Jam buka belum ada datanya,
// jadi jawaban yang menyebut jam pasti karangan.
export const isTrustworthy = (text, { prices, links }) => Boolean(text)
  && getAmounts(text).every((amount) => prices.has(amount))
  && getLinks(text).every((link) => isKnownLink(link, text, links))
  && !HOURS.test(text)
  && !PHONE.test(text);
