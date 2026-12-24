import ExcelJS from 'exceljs';
import { sumBy } from './reportSummary.js';
import { sumReports } from './recapSummary.js';

// Urutan dan sebutannya mengikuti buku catatan harian cabang. Setelah sebutan: nama menu di website dan laporan PIC.
const MENUS = [
  ['NASI', 'nasi putih', 'nasi'],
  ['N JERUK', 'nutrisari jeruk', 'n jeruk'],
  ['AYAM', 'ayam'],
  ['NILA', 'nila'],
  ['LELE', 'lele'],
  ['BANDENG', 'bandeng presto', 'bandeng'],
  ['TELOR', 'telur dadar', 'telur', 'telor'],
  ['TAHU', 'tahu'],
  ['TEMPE', 'tempe'],
  ['PEDA', 'peda'],
  ['CUMI', 'cumi'],
  ['SEPAT', 'ikan sepat', 'sepat'],
  ['JAMBAL', 'ikan jambal', 'jambal'],
  ['BELAH', 'ikan belah', 'belah'],
  ['TERONG', 'terong goreng', 'terong'],
  ['PETE', 'pete'],
  ['JENGKOL', 'jengkol'],
  ['KOL', 'kol goreng', 'kol'],
  ['JUKUT', 'jukut goreng', 'jukut'],
  ['TOGE', 'oseng toge', 'toge'],
  ['KANGKUNG', 'oseng kangkung', 'kangkung'],
  ['AQUA', 'air mineral', 'aqua'],
  ['JERUK', 'jeruk (es/hangat)', 'jeruk'],
  ['TEH MANIS', 'es teh manis', 'teh manis'],
  ['ES TEH TAWAR', 'es teh tawar'],
  ['CEKER', 'ceker boneless', 'ceker'],
  ['KULIT', 'kulit'],
  ['USUS', 'usus'],
  ['ATI', 'ati'],
];
const LABELS = new Map(MENUS.flatMap(([label, ...names]) => names.map((name) => [name, label])));
const OLD_PRODUCTS = ['nasi', 'ayam', 'lele', 'bandeng'];
const SALARY = /\b(gaji|upah|honor)\b/i;

const FIRST_MENU_COLUMN = 3;
const HEADER_ROW = 3;
const MIN_ADDITIONS = 3;
const NUMBER = '#,##0.###';
const MONEY = '#,##0';
const COLOR = {
  green: 'FFC6E0B4', date: 'FFC6EFCE', orange: 'FFFCE4D6', gray: 'FFD9D9D9', steel: 'FFD6DCE4', yellow: 'FFFFF2CC',
  blue: 'FFD9E1F2', mint: 'FFE2EFDA', darkGray: 'FFA6A6A6', sky: 'FF9BC2E6', navy: 'FF8EA9DB', coral: 'FFF4B084',
};
const ADDITION_COLORS = [COLOR.steel, COLOR.orange, COLOR.yellow];

const longDate = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

const clean = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase();
const labelOf = (name) => LABELS.get(clean(name)) ?? clean(name).toUpperCase();
// Pesanan lama cuma punya jumlah per produk.
const getItems = (order) => order.items ?? OLD_PRODUCTS.map((name) => ({ name, qty: order[name] }));

// Daftar menunya sama di semua tab bulan itu. Menu di luar catatan lama ditaruh di belakang kalau memang dipakai.
const getMenus = (closings) => [...new Set([
  ...MENUS.map(([label]) => label),
  ...closings.flatMap(({ orders, stocks }) => [
    ...orders.flatMap(getItems).filter(({ qty }) => Number(qty) > 0),
    ...stocks.filter(({ id }) => id.startsWith('menu-')),
  ]).map(({ name }) => labelOf(name)),
])];

// Stok per sebutan. Bahan yang bukan menu, misalnya beras, diberi satuan supaya tidak tertukar dengan menu.
const getStocks = ({ stocks, stockDeliveries }, menus) => {
  const rows = new Map();
  for (const stock of stocks) {
    const menu = labelOf(stock.name);
    const label = menus.includes(menu) && !rows.has(menu) ? menu : `${clean(stock.name)} (${clean(stock.unit)})`.toUpperCase();
    rows.set(label, {
      initial: Number(stock.initial),
      actual: Number(stock.actual),
      additions: stockDeliveries.filter(({ materialId }) => materialId === stock.id)
        .sort((first, second) => first.time.localeCompare(second.time)).map(({ quantity }) => Number(quantity)),
      note: [stock.note && `Stok awal: ${stock.note}`, stock.reason].filter(Boolean).join('. '),
    });
  }
  return rows;
};

const put = (sheet, row, column, value, { fill, format, left, bold, border = true } = {}) => {
  const cell = sheet.getCell(row, column);
  cell.value = value;
  cell.alignment = { horizontal: left ? 'left' : 'center', vertical: 'middle' };
  if (bold) cell.font = { bold: true };
  if (format) cell.numFmt = format;
  if (fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
  if (border) cell.border = Object.fromEntries(['top', 'left', 'bottom', 'right'].map((side) => [side, { style: 'thin' }]));
  return cell.address;
};
// Hasilnya ikut disimpan, supaya angkanya tetap muncul di aplikasi yang tidak menghitung rumus.
const formula = (text, result) => ({ formula: text, result: Math.round(result * 1000) / 1000 });
const add = (numbers) => numbers.reduce((total, number) => total + number, 0);

// Tabel atas: satu baris per pelanggan. Mengembalikan jumlah terjual per menu beserta alamat selnya.
const writeOrders = (sheet, orders, menus) => {
  const extras = [
    { header: 'JENIS', value: ({ type }) => type },
    { header: 'BAYAR', value: ({ payment }) => payment },
    { header: 'TOTAL', value: ({ amount }) => Number(amount), format: MONEY },
  ];
  ['NO', 'NAMA CUSTOMER', ...menus, ...extras.map(({ header }) => header)]
    .forEach((header, index) => put(sheet, HEADER_ROW, index + 1, header, { fill: COLOR.green }));

  const first = HEADER_ROW + 1;
  const last = first + Math.max(orders.length, 1) - 1;
  const firstExtra = FIRST_MENU_COLUMN + menus.length;
  const quantities = orders.map((order) => {
    const counts = new Map();
    getItems(order).forEach(({ name, qty }) => counts.set(labelOf(name), (counts.get(labelOf(name)) ?? 0) + (Number(qty) || 0)));
    return counts;
  });
  for (let row = first; row <= last; row += 1) {
    const order = orders[row - first];
    put(sheet, row, 1, order ? row - first + 1 : null);
    put(sheet, row, 2, order?.customer ?? null);
    menus.forEach((menu, index) => put(sheet, row, FIRST_MENU_COLUMN + index, quantities[row - first]?.get(menu) || null, { format: NUMBER }));
    extras.forEach(({ value, format }, index) => put(sheet, row, firstExtra + index, order ? value(order) : null, { format }));
  }

  const totalRow = last + 1;
  const total = (column, result, format) => {
    const { letter } = sheet.getColumn(column);
    return put(sheet, totalRow, column, formula(`SUM(${letter}${first}:${letter}${last})`, result), { fill: COLOR.blue, format, bold: true });
  };
  put(sheet, totalRow, 1, null, { fill: COLOR.blue });
  put(sheet, totalRow, 2, 'TOTAL', { fill: COLOR.blue, bold: true });
  const sold = new Map(menus.map((menu, index) => {
    const count = add(quantities.map((counts) => counts.get(menu) ?? 0));
    return [menu, { count, address: total(FIRST_MENU_COLUMN + index, count, NUMBER) }];
  }));
  put(sheet, totalRow, firstExtra, null, { fill: COLOR.blue });
  put(sheet, totalRow, firstExtra + 1, null, { fill: COLOR.blue });
  total(firstExtra + 2, sumBy(orders, 'amount'), MONEY);
  return { sold, lastRow: totalRow };
};

// Tabel bawah: stok dan penjualan per menu, lalu bahan lain di bawah totalnya.
const writeStocks = (sheet, top, { closing, menus, materials, additions, prices, sold }) => {
  const columns = [
    { key: 'no', header: 'NO', fill: COLOR.orange },
    { key: 'name', header: 'NAMA KOMODITI', fill: COLOR.green },
    { key: 'initial', header: 'STOK AWAL', fill: COLOR.gray, sum: true },
    ...Array.from({ length: additions }, (_, index) => ({
      key: `addition${index}`, header: `TAMBAHAN ${index + 1}`, fill: ADDITION_COLORS[index % ADDITION_COLORS.length], sum: true,
    })),
    { key: 'actual', header: 'STOK AKHIR', fill: COLOR.darkGray, sum: true },
    { key: 'used', header: 'TERPAKAI', fill: COLOR.mint, sum: true },
    { key: 'other', header: 'ONLINE / LAIN', fill: COLOR.blue, sum: true },
    { key: 'sold', header: 'TERJUAL', fill: COLOR.sky, sum: true },
    { key: 'price', header: 'HARGA', fill: COLOR.navy, format: MONEY },
    { key: 'total', header: 'TOTAL', fill: COLOR.coral, format: MONEY, sum: true },
    { key: 'note', header: 'KETERANGAN', left: true, border: false },
  ];
  const columnOf = new Map(columns.map(({ key }, index) => [key, index + 1]));
  const at = (key, row) => `${sheet.getColumn(columnOf.get(key)).letter}${row}`;
  columns.forEach(({ header, fill, left, border }, index) => put(sheet, top, index + 1, header, { fill, left, border }));

  const stocks = getStocks(closing, menus);
  const recorded = new Map(closing.orders.flatMap(getItems).filter(({ unitPrice }) => unitPrice > 0)
    .map(({ name, unitPrice }) => [labelOf(name), Number(unitPrice)]));

  const writeRow = (row, no, name) => {
    const stock = stocks.get(name);
    const count = sold.get(name)?.count;
    // Harga saat dipesan. Kalau tidak tercatat, dipakai harga menu cabang yang sekarang.
    const price = sold.has(name) ? recorded.get(name) ?? prices.get(name) : undefined;
    const used = stock && stock.initial + add(stock.additions) - stock.actual;
    const values = {
      no, name, initial: stock?.initial, actual: stock?.actual,
      ...Object.fromEntries((stock?.additions ?? []).map((quantity, index) => [`addition${index}`, quantity])),
      used: stock && formula(`SUM(${at('initial', row)}:${at(`addition${additions - 1}`, row)})-${at('actual', row)}`, used),
      other: stock && sold.has(name) ? formula(`${at('used', row)}-${at('sold', row)}`, used - count) : undefined,
      sold: sold.has(name) ? formula(sold.get(name).address, count) : undefined,
      price,
      total: price === undefined ? undefined : formula(`${at('sold', row)}*${at('price', row)}`, count * price),
      note: stock?.note || undefined,
    };
    columns.forEach(({ key, fill, format = NUMBER, left, border }, index) => put(sheet, row, index + 1, values[key] ?? null, { fill, format, left, border }));
  };

  const first = top + 1;
  menus.forEach((name, index) => writeRow(first + index, index + 1, name));
  const totalRow = first + menus.length;
  columns.filter(({ key }) => key !== 'note').forEach(({ key, sum, format = NUMBER }, index) => {
    const letter = sheet.getColumn(index + 1).letter;
    const cells = menus.map((_, offset) => sheet.getCell(first + offset, index + 1));
    const result = sum ? add(cells.map((cell) => cell.result ?? cell.value ?? 0)) : 0;
    const value = sum ? formula(`SUM(${letter}${first}:${letter}${totalRow - 1})`, result) : null;
    put(sheet, totalRow, index + 1, key === 'name' ? 'TOTAL' : value, { fill: COLOR.blue, format, bold: true });
  });
  materials.forEach((name, index) => writeRow(totalRow + 1 + index, menus.length + index + 1, name));
  return { lastRow: totalRow + materials.length, moneyColumn: columnOf.get('price') };
};

// Uang masuk dan keluar di kanan bawah, rincian pengeluaran di kiri.
const writeMoney = (sheet, top, labelColumn, closing, apps) => {
  const paid = (method) => sumBy(closing.orders.filter(({ payment }) => payment === method), 'amount');
  const salary = sumBy(closing.expenses.filter(({ description }) => SALARY.test(description)), 'amount');
  const { revenue, expenses, net } = sumReports([{ closing }]);
  const { letter } = sheet.getColumn(labelColumn + 1);
  let row = top;
  const write = (label, value, { note, fill } = {}) => {
    put(sheet, row, labelColumn, label, { left: true, fill, bold: Boolean(fill) });
    const address = put(sheet, row, labelColumn + 1, value, { format: MONEY, fill, bold: Boolean(fill) });
    if (note) put(sheet, row, labelColumn + 2, note, { left: true, border: false });
    row += 1;
    return address;
  };

  write('QRIS', paid('QRIS'));
  write('CASH', paid('Tunai'));
  write('TRANSFER', paid('Transfer'));
  if (paid('Tidak dicatat')) write('TIDAK DICATAT', paid('Tidak dicatat'));
  apps.forEach((name) => {
    const app = closing.deliveries.find((delivery) => delivery.name.toUpperCase() === name);
    write(name, Number(app?.sales) || 0, { note: Number(app?.orders) ? `${Number(app.orders)} pesanan, sebelum potongan` : undefined });
  });
  const income = write('PEMASUKAN', formula(`SUM(${letter}${top}:${letter}${row - 1})`, revenue), { fill: COLOR.mint });
  const firstExpense = row;
  write('GAJI', salary);
  write('BELANJA', expenses - salary);
  const spending = write('PENGELUARAN', formula(`SUM(${letter}${firstExpense}:${letter}${row - 1})`, expenses), { fill: COLOR.orange });
  write('BERSIH', formula(`${income}-${spending}`, net), { fill: COLOR.yellow });

  put(sheet, top, 2, 'RINCIAN PENGELUARAN', { fill: COLOR.green });
  put(sheet, top, 3, 'NOMINAL', { fill: COLOR.green });
  closing.expenses.forEach(({ description, amount }, index) => {
    put(sheet, top + 1 + index, 2, description, { left: true });
    put(sheet, top + 1 + index, 3, Number(amount), { format: MONEY });
  });
};

// Satu bulan satu cabang: tab 1 sampai akhir bulan, satu tab per tanggal.
export const createMonthlyExcel = ({ branchName, days, menu }) => {
  const closings = days.flatMap(({ closing }) => closing ?? []);
  const menus = getMenus(closings);
  const layout = {
    menus,
    materials: [...new Set(closings.flatMap((closing) => [...getStocks(closing, menus).keys()]))].filter((name) => !menus.includes(name)),
    additions: Math.max(MIN_ADDITIONS, ...closings.flatMap((closing) => (
      [...getStocks(closing, menus).values()].map(({ additions }) => additions.length)
    ))),
    prices: new Map(menu.map(({ name, price }) => [labelOf(name), Number(price)])),
  };
  const apps = [...new Set(['GOFOOD', ...closings.flatMap(({ deliveries }) => deliveries)
    .filter(({ sales }) => Number(sales) > 0).map(({ name }) => name.toUpperCase())])];

  const book = new ExcelJS.Workbook();
  book.creator = 'Sambal Joelid';
  days.forEach(({ date, status, closing }) => {
    const sheet = book.addWorksheet(String(Number(date.slice(8))), {
      views: [{ state: 'frozen', xSplit: 2, zoomScale: 85 }],
      pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
      properties: closing ? { tabColor: { argb: COLOR.green } } : {},
    });
    // Kolom kiri dipakai dua tabel, jadi lebarnya mengikuti judul tabel bawah.
    const widths = [...menus, 'JENIS PESANAN', 'BAYAR', 'TOTAL'].map((label, index) => Math.max(index < layout.additions + 8 ? 16 : 11, label.length + 3));
    [6, 28, ...widths].forEach((width, index) => { sheet.getColumn(index + 1).width = width; });
    put(sheet, 1, 2, `Cabang ${branchName}`, { left: true, bold: true, border: false });
    put(sheet, 2, 2, longDate.format(new Date(`${date}T12:00:00+07:00`)), { left: true, fill: COLOR.date, border: false });
    if (!closing) {
      const message = status ? 'Laporan belum dikirim PIC, jadi angkanya belum dimasukkan.' : 'Belum ada laporan di tanggal ini.';
      put(sheet, 4, 2, message, { left: true, border: false });
      return;
    }

    put(sheet, 2, 3, [`Petugas: ${closing.opening.staff}`, closing.opening.time && `buka ${closing.opening.time}`].filter(Boolean).join(', '), { left: true, border: false });
    const { sold, lastRow } = writeOrders(sheet, closing.orders, menus);
    const stock = writeStocks(sheet, lastRow + 3, { ...layout, closing, sold });
    writeMoney(sheet, stock.lastRow + 2, stock.moneyColumn, closing, apps);
  });

  // Begitu dibuka langsung ke tanggal pertama yang ada laporannya.
  const activeTab = Math.max(0, days.findIndex(({ closing }) => closing));
  book.views = [{ x: 0, y: 0, width: 24000, height: 14000, firstSheet: 0, activeTab, visibility: 'visible' }];
  return book.xlsx.writeBuffer();
};
