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

export const DELIVERY_SOURCES = [
  "Gudang pusat",
  "Supplier",
  "Pasar lokal",
  "Transfer cabang lain",
];

// Bahan yang dihitung tiap hari di semua cabang. Jumlahnya selalu diisi PIC.
const MATERIALS = [
  { id: "lele", name: "Lele", unit: "ekor" },
  { id: "ayam", name: "Ayam", unit: "potong" },
  { id: "bandeng", name: "Bandeng", unit: "ekor" },
  { id: "beras", name: "Beras", unit: "kg" },
];

const OJOL_APPS = [
  { id: "gofood", name: "GoFood" },
  { id: "grabfood", name: "GrabFood" },
  { id: "shopeefood", name: "ShopeeFood" },
  { id: "other", name: "Lainnya" },
];

// Template untuk penambahan pesanan manual.
export const EMPTY_ORDER = {
  customer: "",
  type: "Makan di tempat",
  lele: 0,
  ayam: 0,
  bandeng: 0,
  nasi: 0,
  payment: "Tunai",
  amount: "",
};

export function createStock(material) {
  return { ...material, initial: "", note: "", actual: "", reason: "" };
}

// Laporan yang belum pernah diisi.
export function createEmptyReport({ time = "", staff = "" } = {}) {
  return {
    opening: { time, staff },
    stocks: MATERIALS.map(createStock),
    stockDeliveries: [],
    noDeliveryToday: false,
    orders: [],
    // Nilai fee null menandakan potongan belum diatur oleh Admin.
    deliveries: OJOL_APPS.map((app) => ({ ...app, orders: "", sales: "", fee: null })),
    expenses: [],
  };
}
