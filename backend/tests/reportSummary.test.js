import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createReportSchema } from '../src/utils/reportValidators.js';
import { getOperationalDate } from '../src/utils/reportDate.js';
import { getLeftovers, getMissingItems, getTotals } from '../src/utils/reportSummary.js';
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
