import { getDifference, getTotals, round, sumBy } from './reportSummary.js';

const sum = (values) => values.reduce((total, value) => total + value, 0);

// Satu-satunya hitungan uang untuk Dashboard, Rekap, dan Excel, supaya angkanya selalu sama.
export const sumReports = (reports) => {
  const totals = reports.map(({ closing }) => ({ ...getTotals(closing), ojol: sumBy(closing.deliveries, 'orders') }));
  const direct = sumBy(totals, 'pemasukan_langsung');
  const ojol = sumBy(totals, 'pemasukan_ojol');
  const expenses = sumBy(totals, 'pengeluaran');

  return {
    sentReports: reports.length,
    orders: sumBy(totals, 'jumlah_pesanan'),
    ojolOrders: sumBy(totals, 'ojol'),
    direct,
    ojol,
    revenue: direct + ojol,
    expenses,
    net: direct + ojol - expenses,
  };
};

// Pemakaian dihitung dari hitungan fisik: stok awal + kiriman - stok akhir. Berlaku untuk semua bahan.
const getStockUsage = ({ stocks, stockDeliveries }) => stocks.map(({ id, name, unit, initial, actual }) => {
  const incoming = sumBy(stockDeliveries.filter(({ materialId }) => materialId === id), 'quantity');
  return {
    name, unit, initial: Number(initial), incoming, remaining: Number(actual),
    used: Math.max(0, round(Number(initial) + incoming - Number(actual))),
  };
});

// Bahan tambahan diberi ID baru tiap hari, jadi dicocokkan lewat nama dan satuannya.
const materialKey = ({ name, unit }) => `${name.trim().toLowerCase()}|${unit.trim().toLowerCase()}`;

// Laporan harus urut dari tanggal paling lama.
export const groupMaterials = (reports) => {
  const materials = new Map();
  for (const { date, closing } of reports) {
    for (const row of getStockUsage(closing)) {
      const key = materialKey(row);
      if (!materials.has(key)) materials.set(key, []);
      materials.get(key).push({ date, ...row });
    }
  }
  return [...materials.values()];
};

export const summarizeStocks = (reports) => groupMaterials(reports).map((days) => ({
  name: days[0].name,
  unit: days[0].unit,
  initial: days[0].initial,
  incoming: round(sum(days.map(({ incoming }) => incoming))),
  used: round(sum(days.map(({ used }) => used))),
  remaining: days.at(-1).remaining,
}));

export const getTopExpense = (reports) => {
  const groups = new Map();
  for (const { description, amount } of reports.flatMap(({ closing }) => closing.expenses)) {
    const key = description.trim().toLowerCase();
    const group = groups.get(key) ?? { name: description.trim(), amount: 0 };
    groups.set(key, { ...group, amount: group.amount + Number(amount) });
  }
  return [...groups.values()].sort((first, second) => second.amount - first.amount)[0] ?? null;
};

export const getStockIssues = (reports) => reports.flatMap(({ branchName, closing }) => (
  closing.stocks
    .map((stock) => ({
      branchName,
      material: stock.name,
      unit: stock.unit,
      difference: getDifference(stock, closing),
      reason: stock.reason,
    }))
    .filter(({ difference }) => difference !== 0)
));
