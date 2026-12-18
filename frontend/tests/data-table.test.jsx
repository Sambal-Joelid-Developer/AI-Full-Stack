import { render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import DataTable from "../src/components/dashboard/DataTable";
import { RecapTable } from "../src/features/admin/components/RecapTables";

// Di HP tabel admin ditumpuk jadi kartu, jadi tiap sel perlu membawa nama kolomnya sendiri sebagai label.
const label = (cell) => cell.getAttribute("data-label");

test("tiap sel tabel membawa nama kolomnya untuk tampilan kartu di HP", () => {
  render(
    <DataTable
      label="Daftar laporan"
      columns={[
        { key: "branch", header: "Cabang" },
        { key: "status", header: "Status" },
        { key: "action", header: "Aksi", srOnly: true, render: () => <button type="button">Lihat</button> },
      ]}
      rows={[{ id: 1, branch: "Cervino", status: "Terkirim" }]}
    />,
  );

  const [cabang, status, aksi] = within(screen.getByRole("region", { name: "Daftar laporan" })).getAllByRole("cell");
  expect(label(cabang)).toBe("Cabang");
  expect(label(status)).toBe("Status");
  // Kolom aksi isinya sudah tombol, jadi tidak perlu label.
  expect(aksi.hasAttribute("data-label")).toBe(false);
});

test("baris total rekap juga diberi label kolom", () => {
  const angka = { sentReports: 2, expectedReports: 3, orders: 10, direct: 100000, ojol: 50000, revenue: 150000, expenses: 20000, net: 130000 };
  render(<RecapTable rows={[{ branchId: "c1", branchName: "Cervino", share: 1, ...angka }]} total={angka} />);

  const total = screen.getByText("Total").closest("tr");
  const labels = within(total).getAllByRole("cell").map(label);
  expect(labels).toEqual([null, "Laporan", "Pesanan", "Langsung", "Ojol sebelum potongan", "Pemasukan", "Pengeluaran", "Bersih", "Porsi"]);
});

// Lebar wadah tabel ditirukan, karena jsdom tidak menghitung tata letak.
function aturLebarWadah(lebar) {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(lebar);
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback) { this.callback = callback; }
    observe() { this.callback([]); }
    disconnect() {}
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const tabelUji = (
  <DataTable label="Daftar laporan" minWidth="40rem" columns={[{ key: "branch", header: "Cabang" }]} rows={[{ id: 1, branch: "Cervino" }]} />
);

test("tabel jadi kartu kalau wadahnya lebih sempit dari lebar minimum tabel", () => {
  aturLebarWadah(500);
  render(tabelUji);
  expect(screen.getByRole("table").classList.contains("dash-table--cards")).toBe(true);
});

test("tabel tetap tabel biasa kalau wadahnya cukup lebar", () => {
  aturLebarWadah(900);
  render(tabelUji);
  expect(screen.getByRole("table").classList.contains("dash-table--cards")).toBe(false);
});
