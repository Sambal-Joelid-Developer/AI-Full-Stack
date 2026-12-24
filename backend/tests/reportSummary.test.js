import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createReportSchema } from '../src/utils/reportValidators.js';
import { getOperationalDate } from '../src/utils/reportDate.js';
import { getDifference, getLeftovers, getMissingItems, getTotals } from '../src/utils/reportSummary.js';
import { contohLaporan } from './helpers/report.js';

// Lewat validator dulu, karena yang dihitung adalah isi yang sudah jadi angka.
const isiLaporan = (ubah) => createReportSchema
  .validate({ tanggal: getOperationalDate(), closing: contohLaporan(ubah) }).value.closing;

test('total dihitung dari pesanan, ojol, dan pengeluaran', () => {
  assert.deepEqual(getTotals(isiLaporan()), {
    jumlah_pesanan: 6,
    pemasukan_langsung: 125000,
    pemasukan_ojol: 150000,
    pengeluaran: 25000,
  });
});

test('laporan lengkap tidak punya kekurangan', () => {
  assert.deepEqual(getMissingItems(isiLaporan(), {}), []);
});

test('jumlah desimal tidak memunculkan selisih palsu', () => {
  const isi = isiLaporan((laporan) => {
    laporan.orders = [];
    laporan.stocks[0].initial = 0.1;
    laporan.stockDeliveries = [{ ...laporan.stockDeliveries[0], quantity: 0.2 }];
    laporan.stocks[0].actual = 0.3;
  });
  assert.deepEqual(getMissingItems(isi, {}), []);
});

test('sisa stok hanya memuat bahan yang sudah dihitung', () => {
  const { stocks } = isiLaporan((laporan) => { laporan.stocks[1].actual = ''; laporan.stocks[2].actual = 0; });
  assert.deepEqual(getLeftovers(stocks), { lele: 65, beras: 0 });
  assert.deepEqual(getLeftovers(), {});
});

test('selisih tetap terhitung untuk bahan yang dipilih dari daftar menu', () => {
  const isi = isiLaporan((laporan) => {
    laporan.stocks = [
      { id: 'menu-3', name: 'Lele', unit: 'ekor', initial: '50', note: '', actual: '40', reason: '' },
      { id: 'menu-9', name: 'Bandeng Presto', unit: 'ekor', initial: '10', note: '', actual: '10', reason: '' },
      { id: 'menu-7', name: 'Kulit Ayam', unit: 'porsi', initial: '20', note: '', actual: '5', reason: '' },
    ];
    laporan.stockDeliveries = [];
  });
  // Lele terjual 5 di pesanan, jadi harusnya sisa 45.
  assert.deepEqual(isi.stocks.map((stock) => getDifference(stock, isi)), [-5, 0, 0]);
  assert.deepEqual(getMissingItems({ ...isi, noDeliveryToday: true }, {}), ['Tulis alasan selisih Lele.']);
});

test('rincian menu di pesanan manual ikut tersimpan, pesanan lama tanpa rincian tetap diterima', () => {
  const items = [
    { id: 'menu-3', menuItemId: '3', name: 'Lele', unitPrice: 15000, qty: 2, subtotal: 30000 },
    { id: 'tambahan-sambal-ijo', menuItemId: null, name: 'Sambal ijo', unitPrice: 0, qty: 1, subtotal: 5000 },
  ];
  const { orders } = isiLaporan((laporan) => { laporan.orders[0].items = items; });
  assert.deepEqual(orders[0].items, items);
  assert.equal('items' in orders[1], false);
});

test('laporan tanpa bahan sama sekali belum boleh dikirim', () => {
  const isi = isiLaporan((laporan) => { laporan.stocks = []; laporan.stockDeliveries = []; laporan.noDeliveryToday = true; });
  assert.match(getMissingItems(isi, {}).join(' '), /Daftar bahan masih kosong/);
});
