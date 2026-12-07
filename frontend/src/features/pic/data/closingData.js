// Produk yang dipakai form manual dan perhitungan stok.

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

// Data pesanan contoh untuk mode mock.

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

// Pada mode API, stok awal berasal dari Buka Toko dan stok masuk dari Kiriman.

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

// Nilai fee null menandakan potongan belum diatur oleh Admin.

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

// Setiap draft memakai salinan agar data contoh dapat digunakan kembali.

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
