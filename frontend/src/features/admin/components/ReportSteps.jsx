import { useState } from "react";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import DataTable from "../../../components/dashboard/DataTable";
import { formatCount, formatPercent, formatQuantity, formatRupiah } from "../../../utils/reportFormatters";

const ORDER_PREVIEW = 20;
const ITEMS = [["lele", "lele"], ["ayam", "ayam"], ["bandeng", "bandeng"], ["nasi", "nasi"]];

const number = (value) => (value === "" || value === null || value === undefined ? null : Number(value));
const showQuantity = (value, unit) => (number(value) === null ? "—" : formatQuantity(number(value), unit));
const showMoney = (value) => (number(value) === null ? "—" : formatRupiah(number(value)));

// Pesanan baru mencatat semua menunya, pesanan lama cuma empat produk.
function describeOrder(order) {
  const items = order.items
    ? order.items.filter(({ qty }) => Number(qty) > 0).map(({ qty, name }) => `${qty} ${name.toLocaleLowerCase("id-ID")}`)
    : ITEMS.filter(([key]) => Number(order[key]) > 0).map(([key, label]) => `${order[key]} ${label}`);
  return items.join(", ") || "—";
}

function SubSection({ title, children }) {
  return (
    <div className="grid gap-3">
      <h3 className="text-sm font-semibold text-dash-ink">{title}</h3>
      {children}
    </div>
  );
}

function Empty({ children }) {
  return <p className="rounded-xl bg-dash-head px-4 py-3 text-sm text-dash-muted">{children}</p>;
}

function OpeningStep({ closing }) {
  const columns = [
    { key: "name", header: "Bahan", className: "font-semibold" },
    { key: "initial", header: "Stok awal", align: "right", render: ({ initial, unit }) => showQuantity(initial, unit) },
    { key: "note", header: "Catatan", className: "text-dash-muted", render: ({ note }) => note || "—" },
  ];

  return (
    <Card title="Buka Toko" description="Jam buka, petugas jaga, dan stok awal tiap bahan.">
      <dl className="mb-4 grid grid-cols-2 gap-3 text-sm sm:max-w-md">
        <div><dt className="text-dash-muted">Jam buka</dt><dd className="font-semibold tabular">{closing.opening.time || "—"}</dd></div>
        <div><dt className="text-dash-muted">Petugas jaga</dt><dd className="font-semibold">{closing.opening.staff || "—"}</dd></div>
      </dl>
      <DataTable label="Stok awal" columns={columns} rows={closing.stocks} minWidth="28rem" />
    </Card>
  );
}

function DeliveryStep({ closing }) {
  const materials = new Map(closing.stocks.map((stock) => [stock.id, stock]));
  const columns = [
    { key: "time", header: "Jam datang", className: "tabular" },
    { key: "material", header: "Bahan", className: "font-semibold", render: ({ materialId }) => materials.get(materialId)?.name ?? "—" },
    { key: "quantity", header: "Jumlah", align: "right", render: ({ materialId, quantity }) => showQuantity(quantity, materials.get(materialId)?.unit ?? "") },
    { key: "source", header: "Asal kiriman" },
  ];

  return (
    <Card title="Kiriman" description="Bahan yang datang ke cabang hari itu.">
      {closing.stockDeliveries.length
        ? <DataTable label="Daftar kiriman" columns={columns} rows={closing.stockDeliveries} minWidth="30rem" />
        : <Empty>{closing.noDeliveryToday ? "PIC mencatat hari ini tidak ada kiriman." : "Belum ada kiriman yang dicatat."}</Empty>}
    </Card>
  );
}

function OrdersTable({ orders }) {
  const [showAll, setShowAll] = useState(false);
  const columns = [
    { key: "customer", header: "Pelanggan", className: "font-semibold" },
    { key: "type", header: "Jenis" },
    {
      key: "items", header: "Isi pesanan",
      render: describeOrder,
    },
    { key: "payment", header: "Bayar" },
    { key: "amount", header: "Total", align: "right", className: "whitespace-nowrap", render: ({ amount }) => showMoney(amount) },
  ];

  if (!orders.length) return <Empty>Belum ada pesanan yang dicatat.</Empty>;
  return (
    <>
      <DataTable label="Pesanan pelanggan" columns={columns} rows={showAll ? orders : orders.slice(0, ORDER_PREVIEW)} minWidth="36rem" />
      {orders.length > ORDER_PREVIEW && (
        <Button size="sm" onClick={() => setShowAll((value) => !value)} className="justify-self-start">
          {showAll ? "Tampilkan lebih sedikit" : `Tampilkan semua ${formatCount(orders.length)} pesanan`}
        </Button>
      )}
    </>
  );
}

function ClosingStep({ closing }) {
  const incoming = (id) => closing.stockDeliveries
    .filter(({ materialId }) => materialId === id)
    .reduce((total, { quantity }) => total + Number(quantity), 0);
  const stockRows = closing.stocks.map((stock) => {
    const actual = number(stock.actual);
    const used = actual === null ? null : (number(stock.initial) ?? 0) + incoming(stock.id) - actual;
    return { ...stock, incoming: incoming(stock.id), used };
  });

  const stockColumns = [
    { key: "name", header: "Bahan", className: "font-semibold" },
    { key: "initial", header: "Stok awal", align: "right", className: "whitespace-nowrap", render: ({ initial, unit }) => showQuantity(initial, unit) },
    { key: "incoming", header: "Kiriman", align: "right", className: "whitespace-nowrap", render: ({ incoming: value, unit }) => formatQuantity(value, unit) },
    { key: "actual", header: "Stok akhir", align: "right", className: "whitespace-nowrap", render: ({ actual, unit }) => showQuantity(actual, unit) },
    { key: "used", header: "Terpakai", align: "right", className: "whitespace-nowrap", render: ({ used, unit }) => showQuantity(used, unit) },
    { key: "reason", header: "Alasan selisih", className: "text-dash-muted", render: ({ reason }) => reason || "—" },
  ];
  const deliveryColumns = [
    { key: "name", header: "Aplikasi", className: "font-semibold" },
    { key: "orders", header: "Pesanan", align: "right", render: ({ orders }) => (number(orders) === null ? "—" : formatCount(orders)) },
    { key: "sales", header: "Penjualan kotor", align: "right", render: ({ sales }) => showMoney(sales) },
    { key: "fee", header: "Potongan", align: "right", render: ({ fee }) => (fee === null || fee === undefined ? "—" : formatPercent(fee / 100)) },
  ];
  const expenseColumns = [
    { key: "description", header: "Keterangan", render: ({ description }) => description || "—" },
    { key: "amount", header: "Nominal", align: "right", className: "whitespace-nowrap", render: ({ amount }) => showMoney(amount) },
  ];
  const ojol = closing.deliveries.filter(({ orders, sales }) => number(orders) || number(sales));

  return (
    <Card title="Closing" description="Pesanan, stok akhir, pemasukan ojol, dan pengeluaran." bodyClassName="grid gap-6 p-5">
      <SubSection title="Pesanan pelanggan"><OrdersTable orders={closing.orders} /></SubSection>
      <SubSection title="Stok akhir">
        <DataTable label="Stok akhir" columns={stockColumns} rows={stockRows} minWidth="36rem" />
      </SubSection>
      <SubSection title="Pesanan ojol">
        {ojol.length ? <DataTable label="Pesanan ojol" columns={deliveryColumns} rows={ojol} minWidth="30rem" /> : <Empty>Tidak ada pesanan ojol.</Empty>}
      </SubSection>
      <SubSection title="Pengeluaran">
        {closing.expenses.length
          ? <DataTable label="Pengeluaran" columns={expenseColumns} rows={closing.expenses} minWidth="22rem" />
          : <Empty>Tidak ada pengeluaran.</Empty>}
      </SubSection>
    </Card>
  );
}

// Isi laporan PIC per langkah, persis seperti yang mereka isi.
export default function ReportSteps({ closing }) {
  return (
    <div className="grid gap-5">
      <OpeningStep closing={closing} />
      <DeliveryStep closing={closing} />
      <ClosingStep closing={closing} />
    </div>
  );
}
