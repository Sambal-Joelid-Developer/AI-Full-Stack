import { isBlank, summarizeStocks, toNumber } from "./closingCalculations";

const nameList = new Intl.ListFormat("id-ID");
const joinNames = (rows) => nameList.format(rows.map(({ name }) => name));

function getOpeningProblems({ opening, stocks }, yesterdayStocks) {
  const problems = [];
  const emptyStocks = stocks.filter(({ initial }) => isBlank(initial));
  const unexplained = stocks.filter((stock) => (
    !isBlank(stock.initial)
    && yesterdayStocks[stock.id] !== undefined
    && toNumber(stock.initial) !== yesterdayStocks[stock.id]
    && isBlank(stock.note)
  ));

  if (isBlank(opening.time)) problems.push("Jam toko dibuka belum diisi.");
  if (isBlank(opening.staff)) problems.push("Nama petugas yang jaga belum diisi.");
  if (!stocks.length) problems.push("Daftar bahan masih kosong. Tambahkan minimal satu bahan di Buka Toko.");
  if (emptyStocks.length) problems.push(`Stok awal ${joinNames(emptyStocks)} belum diisi.`);
  if (unexplained.length) {
    problems.push(`Tulis catatan kenapa stok awal ${joinNames(unexplained)} beda dari sisa kemarin.`);
  }

  return problems;
}

function getDeliveryProblems({ stockDeliveries, noDeliveryToday }) {
  return stockDeliveries.length || noDeliveryToday
    ? []
    : ["Catat kiriman yang datang, atau centang kalau hari ini tidak ada kiriman."];
}

function getClosingProblems(draft) {
  const problems = [];
  const stocks = summarizeStocks(draft);
  const emptyStocks = stocks.filter(({ actual }) => isBlank(actual));
  const unexplained = stocks.filter(({ difference, reason }) => difference && isBlank(reason));
  // Ojol yang tidak dipakai boleh kosong, tapi jangan terisi setengah.
  const halfFilled = draft.deliveries.filter(({ orders, sales }) => isBlank(orders) !== isBlank(sales));

  if (emptyStocks.length) problems.push(`Stok akhir ${joinNames(emptyStocks)} belum diisi.`);
  if (unexplained.length) problems.push(`Tulis alasan selisih ${joinNames(unexplained)}.`);
  if (halfFilled.length) {
    problems.push(`Lengkapi jumlah pesanan dan penjualan ${joinNames(halfFilled)}.`);
  }
  if (draft.expenses.some(({ description, amount }) => isBlank(description) || isBlank(amount))) {
    problems.push("Lengkapi keterangan dan nominal pengeluaran, atau hapus barisnya.");
  }

  return problems;
}

// Daftar hal yang masih kurang di tiap langkah. Kosong berarti langkah itu selesai.
export function getStepProblems(draft, yesterdayStocks = {}) {
  return {
    1: getOpeningProblems(draft, yesterdayStocks),
    2: getDeliveryProblems(draft),
    3: getClosingProblems(draft),
  };
}
