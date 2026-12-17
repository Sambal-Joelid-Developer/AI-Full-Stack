// Aturannya harus sama dengan halaman PIC: closingCalculations.js dan reportProgress.js di frontend.
const PRODUCTS = ['lele', 'ayam', 'bandeng', 'nasi'];

const nameList = new Intl.ListFormat('id-ID');
const joinNames = (rows) => nameList.format(rows.map(({ name }) => name));

const isBlank = (value) => value === '' || value === undefined;
export const sumBy = (rows, field) => rows.reduce((total, row) => total + (Number(row[field]) || 0), 0);
// Tanpa ini 0,1 + 0,2 dianggap tidak sama dengan 0,3.
export const round = (value) => Math.round(value * 1000) / 1000;

// Bahan yang tidak tercatat di pesanan (beras dan bahan tambahan) tidak punya selisih.
export const getDifference = ({ id, initial, actual }, { stockDeliveries, orders }) => {
  if (!PRODUCTS.includes(id) || isBlank(initial) || isBlank(actual)) return 0;

  const incoming = sumBy(stockDeliveries.filter(({ materialId }) => materialId === id), 'quantity');
  return round(actual - (initial + incoming - sumBy(orders, id)));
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
