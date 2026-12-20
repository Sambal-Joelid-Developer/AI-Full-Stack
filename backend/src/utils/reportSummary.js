// Aturannya harus sama dengan halaman PIC: closingCalculations.js dan reportProgress.js di frontend.
const PRODUCTS = ['lele', 'ayam', 'bandeng', 'nasi'];

const nameList = new Intl.ListFormat('id-ID');
const joinNames = (rows) => nameList.format(rows.map(({ name }) => name));

const isBlank = (value) => value === '' || value === undefined;
export const sumBy = (rows, field) => rows.reduce((total, row) => total + (Number(row[field]) || 0), 0);
// Tanpa ini 0,1 + 0,2 dianggap tidak sama dengan 0,3.
export const round = (value) => Math.round(value * 1000) / 1000;

const normalize = (name) => name.trim().toLowerCase();

// Bahan yang dipilih dari daftar menu ID-nya menu-<nomor>, jadi dikenali dari namanya, misalnya "Bandeng Presto".
const getProduct = ({ id, name }) => {
  if (PRODUCTS.includes(id)) return id;
  if (!id.startsWith('menu-')) return null;
  return PRODUCTS.find((product) => `${normalize(name)} `.startsWith(`${product} `)) ?? null;
};

// Pesanan baru punya rincian menu, pesanan lama cuma punya jumlah per produk.
const getSold = ({ id, name }, product, orders) => orders.reduce((total, order) => {
  if (id === product || !order.items) return total + (Number(order[product]) || 0);
  return total + sumBy(order.items.filter((item) => item.id === id || normalize(item.name) === normalize(name)), 'qty');
}, 0);

// Bahan yang tidak tercatat di pesanan (beras dan bahan tambahan) tidak punya selisih.
export const getDifference = (stock, { stockDeliveries, orders }) => {
  const { id, initial, actual } = stock;
  const product = getProduct(stock);
  if (!product || isBlank(initial) || isBlank(actual)) return 0;

  const incoming = sumBy(stockDeliveries.filter(({ materialId }) => materialId === id), 'quantity');
  return round(actual - (initial + incoming - getSold(stock, product, orders)));
};

export const getTotals = ({ orders, deliveries, expenses }) => ({
  jumlah_pesanan: orders.length + sumBy(deliveries, 'orders'),
  pemasukan_langsung: sumBy(orders, 'amount'),
  pemasukan_ojol: sumBy(deliveries, 'sales'),
  pengeluaran: sumBy(expenses, 'amount'),
});

// Stok akhir per bahan, misalnya { lele: 48 }. Dipakai sebagai "sisa kemarin" di laporan berikutnya.
export const getLeftovers = (stocks = []) => Object.fromEntries(
  stocks.filter(({ actual }) => !isBlank(actual)).map(({ id, actual }) => [id, actual]),
);

// Daftar hal yang masih kurang. Kosong berarti laporan boleh dikirim.
export const getMissingItems = (isi, sisaKemarin) => {
  const { opening, stocks, stockDeliveries, noDeliveryToday, deliveries, expenses } = isi;
  const noInitial = stocks.filter(({ initial }) => isBlank(initial));
  const noNote = stocks.filter(({ id, initial, note }) => (
    !isBlank(initial) && id in sisaKemarin && initial !== sisaKemarin[id] && isBlank(note)
  ));
  const noActual = stocks.filter(({ actual }) => isBlank(actual));
  const noReason = stocks.filter((stock) => getDifference(stock, isi) !== 0 && isBlank(stock.reason));
  const halfFilled = deliveries.filter(({ orders, sales }) => isBlank(orders) !== isBlank(sales));

  return [
    isBlank(opening.time) && 'Jam toko dibuka belum diisi.',
    isBlank(opening.staff) && 'Nama petugas yang jaga belum diisi.',
    !stocks.length && 'Daftar bahan masih kosong. Tambahkan minimal satu bahan di Buka Toko.',
    noInitial.length && `Stok awal ${joinNames(noInitial)} belum diisi.`,
    noNote.length && `Tulis catatan kenapa stok awal ${joinNames(noNote)} beda dari sisa kemarin.`,
    !stockDeliveries.length && !noDeliveryToday
      && 'Catat kiriman yang datang, atau centang kalau hari ini tidak ada kiriman.',
    noActual.length && `Stok akhir ${joinNames(noActual)} belum diisi.`,
    noReason.length && `Tulis alasan selisih ${joinNames(noReason)}.`,
    halfFilled.length && `Lengkapi jumlah pesanan dan penjualan ${joinNames(halfFilled)}.`,
    expenses.some(({ description, amount }) => isBlank(description) || isBlank(amount))
      && 'Lengkapi keterangan dan nominal pengeluaran, atau hapus barisnya.',
  ].filter(Boolean);
};
