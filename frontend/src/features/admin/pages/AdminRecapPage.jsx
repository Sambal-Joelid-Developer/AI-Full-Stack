import { useState } from "react";
import { ClipboardCheck, Download, ReceiptText, TrendingUp, Wallet } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import { DataState, EmptyState } from "../../../components/dashboard/Feedback";
import { inputClass } from "../../../components/dashboard/Field";
import PageHeader from "../../../components/dashboard/PageHeader";
import StatCard from "../../../components/dashboard/StatCard";
import useApi from "../../../hooks/useApi";
import useToast from "../../../hooks/useToast";
import { downloadRecapExcel, getRecap } from "../../../services/adminApi";
import { checkRecapRange } from "../../../utils/adminForms";
import { getOperationalDate, shiftDate } from "../../../utils/reportDate";
import { formatLongDate, formatRupiah } from "../../../utils/reportFormatters";
import MonthlyExcelCard from "../components/MonthlyExcelCard";
import { RecapTable, StockTables } from "../components/RecapTables";

const labelClass = "grid min-w-0 gap-1.5 text-[13px] font-semibold text-dash-ink";

function getPresets(today) {
  const monthStart = `${today.slice(0, 8)}01`;
  const lastMonthEnd = shiftDate(monthStart, -1);
  return [
    { id: "week", label: "7 hari terakhir", from: shiftDate(today, -6), to: today },
    { id: "month", label: "Bulan ini", from: monthStart, to: today },
    { id: "lastMonth", label: "Bulan lalu", from: `${lastMonthEnd.slice(0, 8)}01`, to: lastMonthEnd },
  ];
}

export default function AdminRecapPage() {
  const toast = useToast();
  const [today] = useState(getOperationalDate);
  const presets = getPresets(today);
  const [range, setRange] = useState({ from: presets[1].from, to: presets[1].to, branchId: "" });
  const [downloading, setDownloading] = useState(false);
  const rangeError = checkRecapRange(range);
  const query = { from: range.from, to: range.to, branchId: range.branchId || undefined };
  const recap = useApi(({ signal }) => getRecap({ signal, ...query }), {
    key: JSON.stringify(query), enabled: !rangeError, keepPrevious: true,
  });
  const data = recap.data;
  const activePreset = presets.find(({ from, to }) => from === range.from && to === range.to)?.id;

  const change = (value) => setRange((previous) => ({ ...previous, ...value }));

  async function download() {
    setDownloading(true);
    try {
      await downloadRecapExcel(query);
      toast("File Excel rekap diunduh.");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Rekap Laporan"
        description="Pemasukan, pengeluaran, dan stok dari laporan yang sudah dikirim PIC. Angka di halaman ini sama dengan isi file Excel."
        actions={(
          <Button variant="accent" icon={Download} disabled={Boolean(rangeError) || downloading} onClick={download}>
            {downloading ? "Menyiapkan…" : "Unduh Excel"}
          </Button>
        )}
      />

      <Card className="mb-5" bodyClassName="grid gap-4 p-5">
        <div role="group" aria-label="Pilihan rentang" className="flex flex-wrap gap-2">
          {presets.map(({ id, label, from, to }) => (
            <Button key={id} size="sm" variant={activePreset === id ? "accent" : "outline"} aria-pressed={activePreset === id} onClick={() => change({ from, to })}>
              {label}
            </Button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={labelClass}>
            Dari tanggal
            <input type="date" value={range.from} onChange={(event) => change({ from: event.target.value })} aria-invalid={rangeError ? true : undefined} className={inputClass} />
          </label>
          <label className={labelClass}>
            Sampai tanggal
            <input type="date" value={range.to} onChange={(event) => change({ to: event.target.value })} aria-invalid={rangeError ? true : undefined} className={inputClass} />
          </label>
          <label className={labelClass}>
            Cabang
            <select value={range.branchId} onChange={(event) => change({ branchId: event.target.value })} className={inputClass}>
              <option value="">Semua cabang</option>
              {data?.branches.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        </div>
        {rangeError
          ? <p role="alert" className="text-sm font-medium text-dash-danger">{rangeError}</p>
          : <p className="text-sm text-dash-muted">{formatLongDate(range.from)} sampai {formatLongDate(range.to)}</p>}
      </Card>

      <MonthlyExcelCard today={today} branches={data?.branches ?? []} />

      {!rangeError && (
        <DataState loading={recap.loading} error={recap.error} onRetry={recap.reload}>
          {data && (
            <div className={`grid gap-5 transition-opacity ${recap.refreshing ? "opacity-60" : ""}`} aria-busy={recap.refreshing}>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={Wallet} tone="green" label="Pemasukan" value={formatRupiah(data.total.revenue)} note={`Langsung ${formatRupiah(data.total.direct)}, ojol sebelum potongan ${formatRupiah(data.total.ojol)}`} />
                <StatCard icon={ReceiptText} tone="red" label="Pengeluaran" value={formatRupiah(data.total.expenses)} />
                <StatCard icon={TrendingUp} tone="blue" label="Pemasukan bersih" value={formatRupiah(data.total.net)} note="Pemasukan dikurangi pengeluaran" />
                <StatCard
                  icon={ClipboardCheck}
                  tone="yellow"
                  label="Laporan terkirim"
                  value={`${data.total.sentReports}/${data.total.expectedReports}`}
                  note={data.unfinished ? `${data.unfinished} laporan belum terkirim, belum dihitung` : "Semua laporan di rentang ini sudah terkirim"}
                />
              </div>
              <Card title="Per cabang" description="Porsi dihitung dari total pemasukan." bodyClassName="p-0 pb-2 pt-4">
                {data.rows.length ? <RecapTable rows={data.rows} total={data.total} /> : <EmptyState title="Belum ada cabang" />}
              </Card>
              <Card title="Stok per cabang" description="Stok awal dari laporan pertama, sisa dari laporan terakhir di rentang ini.">
                {data.stocks.length
                  ? <StockTables stocks={data.stocks} />
                  : <EmptyState title="Belum ada catatan stok">Stok muncul setelah ada laporan terkirim di rentang ini.</EmptyState>}
              </Card>
            </div>
          )}
        </DataState>
      )}
    </>
  );
}
