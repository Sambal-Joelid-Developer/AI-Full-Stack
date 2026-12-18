import DataTable from "../../../components/dashboard/DataTable";
import { formatCount, formatPercent, formatQuantity, formatRupiah } from "../../../utils/reportFormatters";

const money = (key, header, extra = {}) => ({
  key, header, align: "right", className: "whitespace-nowrap", render: (row) => formatRupiah(row[key]), ...extra,
});

const COLUMNS = [
  { key: "branchName", header: "Cabang", className: "font-semibold" },
  { key: "reports", header: "Laporan", align: "right", render: ({ sentReports, expectedReports }) => `${sentReports}/${expectedReports}` },
  { key: "orders", header: "Pesanan", align: "right", render: ({ orders }) => formatCount(orders) },
  money("direct", "Langsung"),
  money("ojol", "Ojol sebelum potongan"),
  money("revenue", "Pemasukan", { className: "font-semibold whitespace-nowrap" }),
  money("expenses", "Pengeluaran"),
  money("net", "Bersih"),
  { key: "share", header: "Porsi", align: "right", render: ({ share }) => formatPercent(share) },
];

// Baris total ikut diberi nama kolom supaya tetap terbaca saat tabel ditumpuk jadi kartu di HP.
const header = (key) => COLUMNS.find((column) => column.key === key).header;

export function RecapTable({ rows, total }) {
  const footer = (
    <tr className="bg-dash-foot font-bold text-dash-green-dark">
      <td className="px-3 py-3.5">Total</td>
      <td data-label={header("reports")} className="px-3 py-3.5 text-right">{`${total.sentReports}/${total.expectedReports}`}</td>
      <td data-label={header("orders")} className="px-3 py-3.5 text-right">{formatCount(total.orders)}</td>
      {["direct", "ojol", "revenue", "expenses", "net"].map((key) => (
        <td key={key} data-label={header(key)} className="px-3 py-3.5 text-right whitespace-nowrap">{formatRupiah(total[key])}</td>
      ))}
      <td data-label={header("share")} className="px-3 py-3.5 text-right">{total.revenue ? "100%" : "0%"}</td>
    </tr>
  );

  return <DataTable label="Rekap per cabang" columns={COLUMNS} rows={rows} rowKey="branchId" minWidth="62rem" footer={footer} />;
}

const quantity = (key, header) => ({ key, header, align: "right", className: "whitespace-nowrap", render: (row) => formatQuantity(row[key], row.unit) });
const STOCK_COLUMNS = [
  { key: "name", header: "Bahan", className: "font-semibold" },
  quantity("initial", "Stok awal"),
  quantity("incoming", "Kiriman"),
  quantity("used", "Terpakai"),
  quantity("remaining", "Sisa"),
];

export function StockTables({ stocks }) {
  return (
    <div className="grid gap-6 2xl:grid-cols-2">
      {stocks.map(({ branchId, branchName, materials }) => (
        <div key={branchId} className="grid gap-2">
          <h3 className="text-sm font-semibold text-dash-ink">{branchName}</h3>
          <DataTable label={`Stok ${branchName}`} columns={STOCK_COLUMNS} rows={materials.map((item) => ({ ...item, id: `${item.name}|${item.unit}` }))} minWidth="31rem" />
        </div>
      ))}
    </div>
  );
}
