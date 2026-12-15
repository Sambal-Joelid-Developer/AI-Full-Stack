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

export function calculateOrderTotals(orders) {
  return Object.fromEntries(
    PRODUCTS.map(({ key }) => [key, sumBy(orders, key)]),
  );
}

export function calculateIncome(orders, paymentMethod) {
  const filteredOrders = orders.filter(
    (order) => order.payment === paymentMethod,
  );

  // Pembayaran yang belum diisi membuat total metode ini belum lengkap.
  if (filteredOrders.some(({ amount }) => isBlank(amount))) {
    return null;
  }

  return filteredOrders.reduce(
    (total, order) => total + toNumber(order.amount),
    0,
  );
}

export function calculateStock(stock, orderTotals) {
  // Pemakaian beras menunggu faktor konversi porsi nasi ke kilogram.
  const used = stock.id === "beras" ? null : (orderTotals[stock.id] ?? 0);

  const expected =
    used === null
      ? null
      : toNumber(stock.initial) + toNumber(stock.incoming) - used;

  const difference =
    expected === null || isBlank(stock.actual)
      ? null
      : toNumber(stock.actual) - expected;

  return {
    used,
    expected,
    difference,
  };
}

export function calculateIncoming(stockDeliveries, materialId) {
  return sumBy(stockDeliveries.filter((delivery) => delivery.materialId === materialId), "quantity");
}

// Satu-satunya rumus stok. Semua langkah membaca dari sini supaya angkanya selalu sama.
export function summarizeStocks({ stocks, stockDeliveries, orders }) {
  const sold = calculateOrderTotals(orders);

  return stocks.map((stock) => {
    const incoming = calculateIncoming(stockDeliveries, stock.id);
    // Beras dan bahan tambahan tidak tercatat di pesanan, jadi pemakaiannya tidak bisa dihitung.
    const used = sold[stock.id] ?? null;
    const expected = used === null || isBlank(stock.initial)
      ? null
      : toNumber(stock.initial) + incoming - used;
    const difference = expected === null || isBlank(stock.actual)
      ? null
      : toNumber(stock.actual) - expected;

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
