import { describe, expect, test } from "vitest";
import { summarizeReport, summarizeStocks } from "../src/utils/closingCalculations";
import { getStepProblems } from "../src/utils/reportProgress";
import { contohLaporan } from "./helpers/report";

const stok = (draft, id) => summarizeStocks(draft).find((item) => item.id === id);

describe("hitungan stok", () => {
  test("kiriman dijumlahkan dari daftar kiriman", () => {
    expect(stok(contohLaporan(), "lele").incoming).toBe(20);
    expect(stok(contohLaporan(), "ayam").incoming).toBe(0);
  });

  test("seharusnya sisa = stok awal + kiriman - terpakai", () => {
    expect(stok(contohLaporan(), "lele")).toMatchObject({ used: 5, expected: 65, difference: 0 });
    expect(stok(contohLaporan(), "ayam")).toMatchObject({ used: 1, expected: 29, difference: -1 });
  });

  test("bahan yang tidak tercatat di pesanan tidak punya selisih", () => {
    expect(stok(contohLaporan(), "beras")).toMatchObject({ used: null, expected: null, difference: null });
  });

  test("jumlah desimal tidak memunculkan selisih palsu", () => {
    const draft = contohLaporan();
    draft.orders = [];
    draft.stockDeliveries = [{ ...draft.stockDeliveries[0], quantity: 0.2 }];
    Object.assign(draft.stocks[0], { initial: "0.1", actual: "0.3" });
    expect(stok(draft, "lele")).toMatchObject({ expected: 0.3, difference: 0 });
  });

  test("bahan dari daftar menu dihitung dari rincian menu di pesanan", () => {
    const draft = contohLaporan();
    draft.stockDeliveries = [];
    draft.stocks = [
      { id: "menu-3", name: "Lele", unit: "ekor", initial: "50", note: "", actual: "45", reason: "" },
      { id: "menu-9", name: "Ayam Geprek", unit: "porsi", initial: "20", note: "", actual: "17", reason: "" },
      { id: "menu-7", name: "Kulit Ayam", unit: "porsi", initial: "20", note: "", actual: "5", reason: "" },
    ];
    // Pesanan pertama dari form baru, pesanan kedua dari form lama (2 lele).
    draft.orders[0] = {
      ...draft.orders[0], lele: 1, ayam: 5,
      items: [{ id: "menu-3", name: "Lele", qty: 1 }, { id: "menu-9", name: "Ayam Geprek", qty: 3 }, { id: "menu-7", name: "Kulit Ayam", qty: 2 }],
    };
    expect(stok(draft, "menu-3")).toMatchObject({ used: 3, expected: 47, difference: -2 });
    expect(stok(draft, "menu-9")).toMatchObject({ used: 3, difference: 0 });
    expect(stok(draft, "menu-7")).toMatchObject({ used: null, difference: null });
  });

  test("stok akhir yang belum diisi belum punya selisih", () => {
    const draft = contohLaporan();
    draft.stocks[0].actual = "";
    expect(stok(draft, "lele").difference).toBeNull();
  });
});

test("ringkasan memakai penjualan ojol dan total pesanan", () => {
  expect(summarizeReport(contohLaporan())).toMatchObject({
    orderCount: 2,
    directIncome: 125000,
    ojolOrderCount: 4,
    ojolIncome: 150000,
    expenseCount: 1,
    expenseTotal: 25000,
  });
});

describe("kelengkapan tiap langkah", () => {
  const kurang = (langkah, ubah, yesterdayStocks) => {
    const draft = contohLaporan();
    ubah(draft);
    return getStepProblems(draft, yesterdayStocks)[langkah].join(" ");
  };

  test("laporan lengkap tidak punya kekurangan", () => {
    expect(getStepProblems(contohLaporan())).toEqual({ 1: [], 2: [], 3: [] });
  });

  test("daftar bahan tidak boleh kosong", () => {
    expect(kurang(1, (draft) => { draft.stocks = []; })).toMatch(/Daftar bahan masih kosong/);
  });

  test("Buka Toko butuh jam, petugas, dan stok awal", () => {
    expect(kurang(1, (d) => { d.opening.time = ""; })).toMatch(/Jam toko dibuka/);
    expect(kurang(1, (d) => { d.opening.staff = "  "; })).toMatch(/petugas/i);
    expect(kurang(1, (d) => { d.stocks[1].initial = ""; })).toMatch(/Stok awal Ayam/);
  });

  test("stok awal 0 dianggap sudah diisi", () => {
    expect(kurang(1, (d) => { d.stocks[0].initial = "0"; })).toBe("");
  });

  test("catatan wajib kalau stok awal beda dari sisa kemarin", () => {
    expect(kurang(1, () => {}, { lele: 48 })).toMatch(/catatan.*Lele/i);
    expect(kurang(1, (d) => { d.stocks[0].note = "Tambahan freezer"; }, { lele: 48 })).toBe("");
    expect(kurang(1, () => {}, { lele: 50 })).toBe("");
  });

  test("Kiriman selesai kalau ada kiriman atau ditandai tidak ada", () => {
    expect(kurang(2, (d) => { d.stockDeliveries = []; })).toMatch(/tidak ada kiriman/);
    expect(kurang(2, (d) => { d.stockDeliveries = []; d.noDeliveryToday = true; })).toBe("");
  });

  test("Closing butuh stok akhir dan alasan selisih", () => {
    expect(kurang(3, (d) => { d.stocks[2].actual = ""; })).toMatch(/Stok akhir Beras/);
    expect(kurang(3, (d) => { d.stocks[1].reason = ""; })).toMatch(/selisih Ayam/i);
  });

  test("penjualan ojol dan pengeluaran tidak boleh terisi setengah", () => {
    expect(kurang(3, (d) => { d.deliveries[0].sales = ""; })).toMatch(/GoFood/);
    expect(kurang(3, (d) => { d.expenses[0].amount = ""; })).toMatch(/pengeluaran/i);
  });
});
