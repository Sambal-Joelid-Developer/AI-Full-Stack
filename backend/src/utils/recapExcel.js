import ExcelJS from 'exceljs';

const RUPIAH = '"Rp" #,##0';
const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E6B3F' } };
const TOTAL_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF6DB' } };

const MONEY_COLUMNS = [
  { header: 'Pemasukan langsung', key: 'direct', width: 20, style: { numFmt: RUPIAH } },
  { header: 'Ojol (sebelum potongan)', key: 'ojol', width: 24, style: { numFmt: RUPIAH } },
  { header: 'Total pemasukan', key: 'revenue', width: 18, style: { numFmt: RUPIAH } },
  { header: 'Pengeluaran', key: 'expenses', width: 16, style: { numFmt: RUPIAH } },
  { header: 'Pemasukan - pengeluaran', key: 'net', width: 24, style: { numFmt: RUPIAH } },
];

const styleHeader = (sheet) => {
  const row = sheet.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.eachCell((cell) => { cell.fill = HEADER_FILL; });
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
};

// Semua angkanya dari getRecap, tidak ada yang dihitung ulang di sini.
export const createRecapExcel = (recap) => {
  const book = new ExcelJS.Workbook();
  book.creator = 'Sambal Joelid';

  const summary = book.addWorksheet('Ringkasan');
  summary.columns = [
    { header: 'Cabang', key: 'branchName', width: 26 },
    { header: 'Laporan terkirim', key: 'sentReports', width: 18 },
    { header: 'Hari dalam rentang', key: 'expectedReports', width: 20 },
    { header: 'Pesanan', key: 'orders', width: 12 },
    { header: 'Pesanan ojol', key: 'ojolOrders', width: 14 },
    ...MONEY_COLUMNS,
    { header: 'Porsi', key: 'share', width: 10, style: { numFmt: '0.0%' } },
  ];
  recap.rows.forEach((row) => summary.addRow(row));
  const total = summary.addRow({ branchName: 'Total', ...recap.total, share: recap.total.revenue ? 1 : 0 });
  total.font = { bold: true };
  total.eachCell((cell) => { cell.fill = TOTAL_FILL; });
  summary.addRow([]);
  summary.addRow([`Periode ${recap.from} sampai ${recap.to}`]);
  summary.addRow([`Laporan yang belum terkirim dan belum dihitung: ${recap.unfinished}`]);

  const daily = book.addWorksheet('Harian');
  daily.columns = [
    { header: 'Tanggal', key: 'date', width: 14 },
    { header: 'Cabang', key: 'branchName', width: 26 },
    { header: 'Pesanan', key: 'orders', width: 12 },
    { header: 'Pesanan ojol', key: 'ojolOrders', width: 14 },
    ...MONEY_COLUMNS,
  ];
  recap.daily.forEach((row) => daily.addRow(row));

  const stocks = book.addWorksheet('Stok');
  stocks.columns = [
    { header: 'Cabang', key: 'branchName', width: 26 },
    { header: 'Bahan', key: 'name', width: 20 },
    { header: 'Satuan', key: 'unit', width: 12 },
    { header: 'Stok awal', key: 'initial', width: 12 },
    { header: 'Kiriman', key: 'incoming', width: 12 },
    { header: 'Terpakai', key: 'used', width: 12 },
    { header: 'Sisa', key: 'remaining', width: 12 },
  ];
  recap.stocks.forEach(({ branchName, materials }) => {
    materials.forEach((material) => stocks.addRow({ branchName, ...material }));
  });

  [summary, daily, stocks].forEach(styleHeader);
  return book.xlsx.writeBuffer();
};
