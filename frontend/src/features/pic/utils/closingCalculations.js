import { PRODUCTS } from "../data/closingData";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const quantity = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

function isBlank(value) {
  return value == null || value === "";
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

export function calculateOrderTotals(orders) {
  return Object.fromEntries(
    PRODUCTS.map(({ key }) => [
      key,
      orders.reduce((total, order) => total + toNumber(order[key]), 0),
    ]),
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

export function calculateDeliveryIncome({ fee, sales }) {
  if (isBlank(fee) || isBlank(sales)) return null;

  return toNumber(sales) * (1 - fee / 100);
}
