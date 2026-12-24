import { CERVINO_HISTORY } from '../data/cervinoHistory.js';
import { getDatesBetween, shiftDate } from './reportDate.js';
import { groupMaterials } from './recapSummary.js';

// Syarat dari tim AI: 30 menu, minimal 28 hari berurutan tanpa bolong.
export const REQUIRED_DAYS = 28;
export const OUT_WINDOW = 14;
// Sama dengan batas "sering habis" di layanan tim AI: minimal 3 dari 14 hari.
export const OFTEN_OUT_DAYS = 3;
const SAFETY = 0.84;

// code dipakai model, name dan aliases nama yang dipakai di menu website dan laporan PIC.
export const MODEL_MENUS = [
  { code: 'aqua', name: 'Air Mineral', aliases: ['aqua'] },
  { code: 'ati', name: 'Ati', aliases: [] },
  { code: 'ayam', name: 'Ayam', aliases: [] },
  { code: 'badak', name: 'Sarsaparilla Badak', aliases: ['badak'] },
  { code: 'bandeng', name: 'Bandeng Presto', aliases: ['bandeng'] },
  { code: 'belah', name: 'Ikan Belah', aliases: ['belah'] },
  { code: 'ceker', name: 'Ceker Boneless', aliases: ['ceker'] },
  { code: 'cumi', name: 'Cumi', aliases: [] },
  { code: 'jambal', name: 'Ikan Jambal', aliases: ['jambal'] },
  { code: 'jengkol', name: 'Jengkol', aliases: [] },
  { code: 'jeruk', name: 'Jeruk (Es/Hangat)', aliases: ['jeruk'] },
  { code: 'jukut', name: 'Jukut Goreng', aliases: ['jukut'] },
  { code: 'kangkung', name: 'Oseng Kangkung', aliases: ['kangkung'] },
  { code: 'kol', name: 'Kol Goreng', aliases: ['kol'] },
  { code: 'kulit', name: 'Kulit', aliases: [] },
  { code: 'lele', name: 'Lele', aliases: [] },
  { code: 'n_jeruk', name: 'Nutrisari Jeruk', aliases: ['n jeruk'] },
  { code: 'nasi', name: 'Nasi Putih', aliases: ['nasi'] },
  { code: 'nila', name: 'Nila', aliases: [] },
  { code: 'peda', name: 'Peda', aliases: [] },
  { code: 'pete', name: 'Pete', aliases: [] },
  { code: 'sepat', name: 'Ikan Sepat', aliases: ['sepat'] },
  { code: 'tahu', name: 'Tahu', aliases: [] },
  { code: 'telor', name: 'Telur Dadar', aliases: ['telur', 'telor'] },
  { code: 'tempe', name: 'Tempe', aliases: [] },
  { code: 'terong', name: 'Terong Goreng', aliases: ['terong'] },
  { code: 'the_manis', name: 'Es Teh Manis', aliases: ['teh manis'] },
  { code: 'the_tawar', name: 'Teh Tawar', aliases: ['es teh tawar'] },
  { code: 'toge', name: 'Oseng Toge', aliases: ['toge'] },
  { code: 'usus', name: 'Usus', aliases: [] },
];

const CODES = new Map(MODEL_MENUS.flatMap(({ code, name, aliases }) => (
  [name, ...aliases].map((label) => [label.toLowerCase(), code])
)));
const NAMES = new Map(MODEL_MENUS.map(({ code, name }) => [code, name]));
export const menuName = (code) => NAMES.get(code) ?? code;

const at = (value, index) => (Array.isArray(value) ? value[index] : value);

// Catatan harian dari tim Data Science, dalam bentuk yang diminta layanan AI.
export const getRecordedHistory = () => {
  const { from, to, onlineCustomers, menus } = CERVINO_HISTORY;
  const dates = getDatesBetween(from, to);
  return {
    source: 'records',
    from,
    to,
    rows: Object.entries(menus).flatMap(([komoditas, { price, used, filled, spikes }]) => used.map((pemakaian, index) => ({
      tanggal: dates[index],
      komoditas,
      pemakaian,
      harga: at(price, index),
      is_synthetic: Number(filled.includes(index)),
      is_spike: Number(spikes.includes(index)),
    }))),
    daily: dates.map((tanggal, index) => ({ tanggal, pelanggan_online: onlineCustomers[index] })),
    outDays: Object.fromEntries(Object.entries(menus).map(([code, { outDays }]) => [code, outDays])),
  };
};

// Pemakaian per menu dari satu laporan. null kalau ada menu yang tidak dicatat PIC.
const readReport = (report) => {
  const menus = new Map();
  for (const [{ name, used, remaining }] of groupMaterials([report])) {
    const code = CODES.get(name.trim().toLowerCase());
    if (!code) continue;
    const previous = menus.get(code) ?? { used: 0, remaining: 0 };
    menus.set(code, { used: previous.used + used, remaining: previous.remaining + remaining });
  }
  return menus.size === MODEL_MENUS.length ? { date: report.date, menus } : null;
};

const lastPrice = (code) => {
  const { price, used } = CERVINO_HISTORY.menus[code];
  return at(price, used.length - 1);
};

// Deretan hari terakhir yang berurutan dan lengkap. Laporan harus urut dari tanggal paling lama.
// Hanya pemakaian stok yang diambil, jadi nama staf, pelanggan, dan uang tidak ikut ke layanan AI.
export const getReportHistory = (reports) => {
  const days = [];
  for (const report of reports.toReversed()) {
    const day = readReport(report);
    if (!day || (days.length && day.date !== shiftDate(days[0].date, -1))) break;
    days.unshift(day);
  }

  return {
    source: 'reports',
    days: days.length,
    from: days[0]?.date ?? null,
    to: days.at(-1)?.date ?? null,
    rows: days.flatMap(({ date, menus }) => [...menus].map(([komoditas, { used }]) => ({
      tanggal: date, komoditas, pemakaian: used, harga: lastPrice(komoditas), is_synthetic: 0, is_spike: 0,
    }))),
    daily: [],
    outDays: Object.fromEntries(MODEL_MENUS.map(({ code }) => [
      code, days.slice(-OUT_WINDOW).filter(({ menus }) => menus.get(code).remaining === 0 && menus.get(code).used > 0).length,
    ])),
  };
};

const mean = (values) => values.reduce((total, value) => total + value, 0) / values.length;
const deviation = (values) => {
  const average = mean(values);
  return Math.sqrt(values.reduce((total, value) => total + (value - average) ** 2, 0) / (values.length - 1));
};

// Aturan cadangan tim AI: rata-rata 28 hari, ditambah 0,84 kali simpangan baku 14 hari supaya stok cukup di 8 dari 10 hari.
export const withReserve = (used, lastDays = used.slice(-OUT_WINDOW)) => (
  mean(used) + (lastDays.length > 1 ? SAFETY * deviation(lastDays) : 0)
);

// Dari catatan tim Data Science, dipakai kalau laporan Cervino di website belum cukup. Bentuknya sama dengan jawaban layanan tim AI.
export const averageForecast = ({ rows }) => MODEL_MENUS.map(({ code }) => {
  const used = rows.filter(({ komoditas }) => komoditas === code).map(({ pemakaian }) => pemakaian).slice(-REQUIRED_DAYS);
  return { komoditas: code, prediksi: mean(used), saran_stok: Math.ceil(withReserve(used)), sumber: 'baseline' };
});
