import { askJson, isAiReady } from './aiClient.js';

const FORMAT = {
  name: 'ringkasan_stok',
  properties: { ringkasan: { type: 'string' }, rekomendasi: { type: 'array', items: { type: 'string' } } },
};
const INSTRUCTION = `Kamu membantu admin warung pecel lele menyiapkan stok. Tulis dalam Bahasa Indonesia sehari-hari yang singkat dan jelas, tanpa markdown.
Pakai HANYA angka dan nama dari DATA. Jangan menghitung atau menjumlahkan angka baru, dan jangan mengarang penyebab. Angkanya perkiraan, bukan kepastian.
ringkasan: satu kalimat utuh tentang dua atau tiga menu yang paling banyak dibutuhkan beserta perkiraan terpakainya dalam sehari. Contoh: "Paling banyak dibutuhkan adalah A sekitar 10, B 8, dan C 5."
rekomendasi: tepat satu kalimat untuk tiap poin berikut, tanpa tambahan lain. Tulis kalimat utuh seperti contohnya, jangan hanya daftar nama.`;
// Tiap bagian data punya poinnya sendiri. Bagian yang kosong tidak disebut, supaya AI tidak mengarang isinya.
const STEPS = {
  paling_dibutuhkan: 'Tiga menu teratas di paling_dibutuhkan beserta angka siapkan. Contoh: "Siapkan A 10, B 8, dan C 5."',
  perlu_dikirim: 'Tiga bahan teratas di perlu_dikirim beserta angka kirim dan satuannya. Contoh: "Kirim A 10 pcs, B 8 porsi, dan C 5 ekor."',
  menu_sering_habis: 'Semua menu di menu_sering_habis. Contoh: "Pantau A dan B karena sering habis."',
  masih_cukup: 'Bahan di masih_cukup. Contoh: "A dan B masih cukup, tidak perlu dikirim."',
};
// Kata kunci dan daftar yang boleh disebut bersamanya.
const CLAIMS = [[/sering habis|kehabisan/i, 'menu_sering_habis'], [/cukup/i, 'masih_cukup']];
const ATTEMPTS = 2;
const MAX_SAVED = 20;

// Data yang sama tidak diringkas ulang, supaya jatah AI tidak habis setiap halaman dibuka.
const saved = new Map();

const numbersIn = (text) => text.match(/\d+/g) ?? [];

const namesOf = (facts) => Object.values(facts).filter(Array.isArray).flat()
  .map((item) => (typeof item === 'string' ? item : item.menu ?? item.bahan));

// true kalau AI bilang suatu menu sering habis atau masih cukup padahal datanya tidak begitu.
const hasFalseClaim = (sentences, facts) => sentences.some((sentence) => CLAIMS.some(([pattern, key]) => (
  pattern.test(sentence) && (!facts[key]?.length
    || namesOf(facts).some((name) => !facts[key].includes(name) && sentence.toLowerCase().includes(name.toLowerCase())))
)));

const write = async (facts, data) => {
  const steps = Object.keys(STEPS).filter((key) => facts[key]?.length).map((key) => `- ${STEPS[key]}`);
  const { ringkasan, rekomendasi } = await askJson([
    { role: 'system', content: `${INSTRUCTION}\n${steps.join('\n')}` },
    { role: 'user', content: `DATA: ${data}` },
  ], FORMAT);
  if (typeof ringkasan !== 'string' || !ringkasan.trim() || !Array.isArray(rekomendasi)) throw new Error('Ringkasan AI tidak bisa dibaca.');

  const known = new Set(numbersIn(data));
  if ([ringkasan, ...rekomendasi].flatMap(numbersIn).some((number) => !known.has(number))) {
    throw new Error('Ringkasan AI memuat angka di luar data.');
  }
  if (hasFalseClaim([ringkasan, ...rekomendasi], facts)) throw new Error('Ringkasan AI memuat klaim yang tidak ada di data.');
  return { text: ringkasan.trim(), recommendations: rekomendasi.slice(0, 3), source: 'ai' };
};

// facts: angka stok saja, tanpa data pelanggan atau uang. null kalau AI mati atau jawabannya tidak bisa dipercaya.
export const summarizeStock = async (facts) => {
  if (!isAiReady()) return null;
  const data = JSON.stringify(facts);
  if (saved.has(data)) return saved.get(data);

  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const summary = await write(facts, data);
      if (saved.size >= MAX_SAVED) saved.delete(saved.keys().next().value);
      saved.set(data, summary);
      return summary;
    } catch (error) {
      console.error('Ringkasan stok gagal dibuat:', error.message);
    }
  }
  return null;
};
