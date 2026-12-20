import { PRODUCTS } from "../data/closingData";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const quantity = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

export function isBlank(value) {
  return value == null || String(value).trim() === "";
}

export function toNumber(value) {
  const result = Number(value);

  return Number.isFinite(result) ? result : 0;
}

export function formatRupiah(value) {
  return rupiah.format(toNumber(value));
}

export function formatNumber(value) {
  return quantity.format(value);
}

export function sumBy(rows, field) {
  return rows.reduce((total, row) => total + toNumber(row[field]), 0);
}

// Tanpa ini 0,1 + 0,2 dianggap tidak sama dengan 0,3.
function round(value) {
  return Math.round(value * 1000) / 1000;
}

export function calculateOrderTotals(orders) {
  return Object.fromEntries(
    PRODUCTS.map(({ key }) => [key, sumBy(orders, key)]),
  );
}

export function calculateIncome(orders, paymentMethod) {
  return sumBy(orders.filter(({ payment }) => payment === paymentMethod), "amount");
}

export function calculateIncoming(stockDeliveries, materialId) {
  return sumBy(stockDeliveries.filter((delivery) => delivery.materialId === materialId), "quantity");
}

const normalize = (name) => name.trim().toLowerCase();

// Bahan yang dipilih dari daftar menu ID-nya menu-<nomor>, jadi dikenali dari namanya, misalnya "Bandeng Presto".
function getProduct({ id, name }) {
  if (PRODUCTS.some(({ key }) => key === id)) return id;
  if (!id.startsWith("menu-")) return null;
  return PRODUCTS.find(({ key }) => `${normalize(name)} `.startsWith(`${key} `))?.key ?? null;
}

// Pesanan baru punya rincian menu, pesanan lama cuma punya jumlah per produk.
function getSold({ id, name }, product, orders) {
  return orders.reduce((total, order) => {
    if (id === product || !order.items) return total + toNumber(order[product]);
    return total + sumBy(order.items.filter((item) => item.id === id || normalize(item.name) === normalize(name)), "qty");
  }, 0);
}

// Satu-satunya rumus stok. Semua langkah membaca dari sini supaya angkanya selalu sama.
export function summarizeStocks({ stocks, stockDeliveries, orders }) {
  return stocks.map((stock) => {
    const product = getProduct(stock);
    const incoming = calculateIncoming(stockDeliveries, stock.id);
    // Beras dan bahan tambahan tidak tercatat di pesanan, jadi pemakaiannya tidak bisa dihitung.
    const used = product && getSold(stock, product, orders);
    const expected = used === null || isBlank(stock.initial)
      ? null
      : round(toNumber(stock.initial) + incoming - used);
    const difference = expected === null || isBlank(stock.actual)
      ? null
      : round(toNumber(stock.actual) - expected);

    return { ...stock, incoming, used, expected, difference };
  });
}

export function summarizeReport(draft) {
  return {
    orderCount: draft.orders.length,
    directIncome: sumBy(draft.orders, "amount"),
    ojolOrderCount: sumBy(draft.deliveries, "orders"),
    ojolIncome: sumBy(draft.deliveries, "sales"),
    expenseCount: draft.expenses.length,
    expenseTotal: sumBy(draft.expenses, "amount"),
    stockRows: summarizeStocks(draft),
  };
}

export function calculateDeliveryIncome({ fee, sales }) {
  if (isBlank(fee) || isBlank(sales)) return null;

  return toNumber(sales) * (1 - fee / 100);
}
