// ======================================================
// KONFIGURASI MASTER DATA
// TODO: Ambil master produk dari database melalui REST API.
// ======================================================

export const PRODUCTS = [
  { key: "lele", label: "Lele" },
  { key: "ayam", label: "Ayam" },
  { key: "bandeng", label: "Bandeng" },
  { key: "nasi", label: "Nasi" },
];

export const PAYMENT_METHODS = ["Tunai", "QRIS", "Transfer"];

export const ORDER_TYPES = [
  "Makan di tempat",
  "Bungkus",
  "Ambil di cabang",
  "Diantar cabang",
];

// ======================================================
// MOCK DATA PESANAN
// TODO: Ganti dengan data pesanan dari backend.
// Data berikut hanya digunakan untuk testing frontend.
// ======================================================

export const INITIAL_ORDERS = [
  {
    id: "demo-1",
    customer: "Bima",
    source: "Web",
    type: "Ambil di cabang",
    lele: 2,
    ayam: 0,
    bandeng: 0,
    nasi: 2,
    payment: "QRIS",
    amount: "",
  },
  {
    id: "demo-2",
    customer: "Meja 07",
    source: "Web",
    type: "Makan di tempat",
    lele: 2,
    ayam: 1,
    bandeng: 0,
    nasi: 3,
    payment: "Tunai",
    amount: "",
  },
  {
    id: "demo-3",
    customer: "Dina",
    source: "Manual",
    type: "Bungkus",
    lele: 0,
    ayam: 2,
    bandeng: 0,
    nasi: 2,
    payment: "Tunai",
    amount: "",
  },
  {
    id: "demo-4",
    customer: "Pak Herman",
    source: "Manual",
    type: "Makan di tempat",
    lele: 1,
    ayam: 0,
    bandeng: 1,
    nasi: 2,
    payment: "Tunai",
    amount: "",
  },
  {
    id: "demo-5",
    customer: "Sinta",
    source: "Web",
    type: "Diantar cabang",
    lele: 3,
    ayam: 2,
    bandeng: 0,
    nasi: 5,
    payment: "Transfer",
    amount: "",
  },
  {
    id: "demo-6",
    customer: "Meja 02",
    source: "Web",
    type: "Makan di tempat",
    lele: 0,
    ayam: 1,
    bandeng: 1,
    nasi: 2,
    payment: "QRIS",
    amount: "",
  },
];

// ======================================================
// MOCK DATA STOK
// TODO: Stok awal berasal dari laporan Buka Toko.
// TODO: Stok masuk berasal dari laporan Kiriman.
// ======================================================

export const INITIAL_STOCKS = [
  {
    id: "lele",
    name: "Lele",
    unit: "ekor",
    initial: 40,
    incoming: 30,
    actual: "",
    reason: "",
  },
  {
    id: "ayam",
    name: "Ayam",
    unit: "potong",
    initial: 30,
    incoming: 20,
    actual: "",
    reason: "",
  },
  {
    id: "bandeng",
    name: "Bandeng",
    unit: "ekor",
    initial: 15,
    incoming: 0,
    actual: "",
    reason: "",
  },
  {
    id: "beras",
    name: "Beras",
    unit: "kg",
    initial: 10,
    incoming: 0,
    actual: "",
    reason: "",
  },
];

// ======================================================
// MOCK DATA APLIKASI OJEK ONLINE
// TODO: Persentase potongan berasal dari pengaturan Admin.
// ======================================================

export const INITIAL_DELIVERIES = [
  {
    id: "gofood",
    name: "GoFood",
    orders: "",
    sales: "",
    fee: null,
  },
  {
    id: "grabfood",
    name: "GrabFood",
    orders: "",
    sales: "",
    fee: null,
  },
  {
    id: "shopeefood",
    name: "ShopeeFood",
    orders: "",
    sales: "",
    fee: null,
  },
  {
    id: "other",
    name: "Lainnya",
    orders: "",
    sales: "",
    fee: null,
  },
];

// Template untuk penambahan pesanan manual.
export const EMPTY_ORDER = {
  customer: "",
  source: "Manual",
  type: "Makan di tempat",
  lele: 0,
  ayam: 0,
  bandeng: 0,
  nasi: 0,
  payment: "Tunai",
  amount: "",
};

// ======================================================
// INISIALISASI DATA CLOSING
// Digunakan oleh closingService.js pada mock mode.
// ======================================================

export function createInitialClosing() {
  return {
    orders: INITIAL_ORDERS.map((order) => ({ ...order })),
    stocks: INITIAL_STOCKS.map((stock) => ({ ...stock })),
    deliveries: INITIAL_DELIVERIES.map((delivery) => ({
      ...delivery,
    })),
    expenses: [],
  };
}

// ======================================================
// UTILITY FUNCTIONS
// Fungsi reusable untuk konversi dan format angka.
// ======================================================

// Mengubah nilai input menjadi angka yang valid.
export function toNumber(value) {
  const result = Number(value);

  return Number.isFinite(result) ? result : 0;
}

// Format nominal ke mata uang Rupiah.
export function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(toNumber(value));
}

// Format angka menggunakan standar Indonesia.
export function formatNumber(value) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 3,
  }).format(value);
}

// ======================================================
// BUSINESS LOGIC
// Perhitungan dipisahkan dari komponen tampilan.
// TODO: Backend wajib memvalidasi ulang perhitungan final.
// ======================================================

// Menghitung total jumlah produk dari seluruh pesanan.
export function calculateOrderTotals(orders) {
  return Object.fromEntries(
    PRODUCTS.map(({ key }) => [
      key,
      orders.reduce((total, order) => total + toNumber(order[key]), 0),
    ]),
  );
}

// Menghitung pemasukan berdasarkan metode pembayaran.
export function calculateIncome(orders, paymentMethod) {
  const filteredOrders = orders.filter(
    (order) => order.payment === paymentMethod,
  );

  // Jangan menampilkan total yang belum lengkap sebagai
  // pemasukan final.
  if (
    filteredOrders.some(
      (order) =>
        order.amount === "" ||
        order.amount === null ||
        order.amount === undefined,
    )
  ) {
    return null;
  }

  return filteredOrders.reduce(
    (total, order) => total + toNumber(order.amount),
    0,
  );
}

// Menghitung pemakaian, perkiraan sisa, dan selisih stok.
export function calculateStock(stock, orderTotals) {
  // TODO: Tentukan aturan konversi porsi nasi ke kg beras.
  // Untuk sementara pemakaian beras belum dihitung.
  const used = stock.id === "beras" ? null : (orderTotals[stock.id] ?? 0);

  const expected =
    used === null
      ? null
      : toNumber(stock.initial) + toNumber(stock.incoming) - used;

  const difference =
    expected === null ||
    stock.actual === "" ||
    stock.actual === null ||
    stock.actual === undefined
      ? null
      : toNumber(stock.actual) - expected;

  return {
    used,
    expected,
    difference,
  };
}
