// Satu hari laporan yang lengkap, bentuknya sama dengan yang dikirim halaman PIC.
export const contohLaporan = (ubah = () => {}) => {
  const isi = {
    opening: { time: '10:00', staff: 'Budi' },
    stocks: [
      { id: 'lele', name: 'Lele', unit: 'ekor', initial: '50', note: '', actual: '65', reason: '' },
      { id: 'ayam', name: 'Ayam', unit: 'potong', initial: '30', note: '', actual: '28', reason: '1 potong jatuh' },
      { id: 'beras', name: 'Beras', unit: 'kg', initial: '10', note: '', actual: '7.5', reason: '' },
    ],
    stockDeliveries: [
      { id: 'k1', time: '11:00', materialId: 'lele', quantity: 15, source: 'Gudang pusat' },
      { id: 'k2', time: '15:00', materialId: 'lele', quantity: 5, source: 'Supplier' },
    ],
    noDeliveryToday: false,
    orders: [
      { id: 'p1', customer: 'Bima', type: 'Bungkus', lele: 3, ayam: 1, bandeng: 0, nasi: 4, payment: 'Tunai', amount: 85000 },
      { id: 'p2', customer: 'Dina', type: 'Bungkus', lele: 2, ayam: 0, bandeng: 0, nasi: 2, payment: 'QRIS', amount: 40000 },
    ],
    deliveries: [
      { id: 'gofood', name: 'GoFood', orders: '4', sales: '150000', fee: null },
      { id: 'grabfood', name: 'GrabFood', orders: '', sales: '', fee: null },
    ],
    expenses: [{ id: 'b1', description: 'Gas', amount: '25000' }],
  };
  ubah(isi);
  return isi;
};
