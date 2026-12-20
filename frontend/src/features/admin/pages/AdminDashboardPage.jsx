import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ClipboardCheck, Download, MessageCircle, PackageCheck, ReceiptText, ShoppingBag, Wallet } from "lucide-react";
import BarChart from "../../../components/dashboard/BarChart";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import ChartLegend from "../../../components/dashboard/ChartLegend";
import { DataState, EmptyState } from "../../../components/dashboard/Feedback";
import { compactInputClass } from "../../../components/dashboard/Field";
import PageHeader from "../../../components/dashboard/PageHeader";
import StatCard from "../../../components/dashboard/StatCard";
import useApi from "../../../hooks/useApi";
import useToast from "../../../hooks/useToast";
import { REPORT_STATUS_TONES } from "../../../data/reportStatuses";
import { downloadRecapExcel, getDashboard, getForecast } from "../../../services/adminApi";
import { getOperationalDate } from "../../../utils/reportDate";
import {
  formatCount, formatDayName, formatLongDate, formatPercent, formatQuantity, formatRupiah, formatRupiahShort,
} from "../../../utils/reportFormatters";
import BranchStatusList from "../components/BranchStatusList";

const SEGMENT_TONES = { green: "bg-pill-green", yellow: "bg-dash-accent", red: "bg-dash-danger", grey: "bg-dash-line" };

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(new Date()));
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function ReportBar({ branches }) {
  return (
    <div aria-hidden="true" className="mt-3 flex gap-1">
      {branches.map(({ id, name, status }) => (
        <span key={id} title={name} className={`h-1.5 flex-1 rounded-full ${SEGMENT_TONES[REPORT_STATUS_TONES[status]]}`} />
      ))}
    </div>
  );
}

function WeekChart({ week, date, today }) {
  const partial = date === today;
  const data = week.map((day) => ({
    key: day.date,
    label: formatLongDate(day.date),
    short: formatDayName(day.date),
    value: day.revenue,
    tone: partial && day.date === today ? "forecast" : "actual",
    detail: `${day.sentReports} laporan`,
  }));

  return (
    <Card title="Pemasukan 7 hari" description="Dari laporan yang sudah terkirim.">
      <div className="grid gap-4">
        <ChartLegend items={[{ tone: "actual", label: "Pemasukan" }, ...(partial ? [{ tone: "forecast", label: "Hari ini, belum lengkap" }] : [])]} />
        <BarChart label="Pemasukan 7 hari terakhir" data={data} format={(value, axis) => (axis ? formatRupiahShort(value) : formatRupiah(value))} />
        <details className="text-sm">
          <summary className="cursor-pointer text-[13px] font-semibold text-dash-green">Lihat sebagai tabel</summary>
          <table className="mt-2 w-full text-left text-[13px]">
            <thead><tr className="text-dash-muted"><th scope="col" className="py-1 font-medium">Tanggal</th><th scope="col" className="py-1 text-right font-medium">Laporan</th><th scope="col" className="py-1 text-right font-medium">Pemasukan</th></tr></thead>
            <tbody>
              {week.map((day) => (
                <tr key={day.date} className="border-t border-dash-line">
                  <td className="py-1.5">{formatLongDate(day.date)}</td>
                  <td className="py-1.5 text-right">{day.sentReports}</td>
                  <td className="py-1.5 text-right">{formatRupiah(day.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </Card>
  );
}

// Daftar cabang dari data dashboard, jadi tetap bisa ganti cabang walau prediksi satu cabang gagal dimuat.
function ForecastCard({ branches }) {
  const [picked, setPicked] = useState("");
  const forecast = useApi(({ signal }) => getForecast({ signal, branchId: picked || undefined }), { key: picked, keepPrevious: true });
  const data = forecast.data;
  const branchId = picked || data?.branchId || branches[0]?.id;
  const needed = data?.materials.filter(({ suggestion }) => suggestion > 0) ?? [];

  return (
    <Card
      title="Prediksi stok besok"
      actions={<Button size="sm" to={branchId ? `/admin/forecast?cabang=${encodeURIComponent(branchId)}` : "/admin/forecast"}>Lihat prediksi</Button>}
    >
      {branches.length > 0 && (
        <label className="mb-4 flex items-center gap-2 text-[13px] font-semibold">
          Cabang
          <select value={branchId} onChange={(event) => setPicked(event.target.value)} className={`${compactInputClass} flex-1`}>
            {branches.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      )}
      <DataState loading={forecast.loading} error={forecast.error} onRetry={forecast.reload}>
        {data && (
          <div className={`transition-opacity ${forecast.refreshing ? "opacity-60" : ""}`} aria-busy={forecast.refreshing}>
            {!data.ready || data.usesOldReports ? (
              <p className="text-sm text-dash-muted">Data {data.branchName} baru {data.availableDays} dari {data.minimumDays} hari laporan. Prediksi muncul setelah cukup.</p>
            ) : needed.length ? (
              <ul className="grid gap-2 text-sm">
                {needed.slice(0, 4).map(({ name, suggestion, unit }) => (
                  <li key={name} className="flex justify-between gap-3"><span>{name}</span><strong className="tabular">Kirim {formatQuantity(suggestion, unit)}</strong></li>
                ))}
              </ul>
            ) : <p className="text-sm text-dash-muted">Semua bahan masih cukup untuk besok.</p>}
          </div>
        )}
      </DataState>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { adminName, inbox } = useOutletContext();
  const toast = useToast();
  const [today] = useState(getOperationalDate);
  const [date, setDate] = useState(today);
  const [downloading, setDownloading] = useState(false);
  const dashboard = useApi(({ signal }) => getDashboard({ signal, date }), { key: date, keepPrevious: true });
  const data = dashboard.data;
  const waiting = inbox.data?.conversations.filter(({ needsReply }) => needsReply).length;
  const hasPanel = Boolean(inbox.data?.panelUrl);

  async function download() {
    setDownloading(true);
    try {
      await downloadRecapExcel({ from: date, to: date });
      toast("File Excel diunduh.");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      setDownloading(false);
    }
  }

  const total = data?.total;
  const sentBranches = data?.branches.filter(({ status }) => status === "submitted").length ?? 0;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${adminName.split(/\s+/)[0]}`}
        description={`${formatLongDate(date)}. Angka di bawah hanya dihitung dari laporan yang sudah dikirim PIC.`}
        actions={(
          <>
            <input type="date" aria-label="Tanggal laporan" value={date} max={today} onChange={(event) => event.target.value && setDate(event.target.value)} className={compactInputClass} />
            <Button variant="accent" icon={Download} disabled={downloading} onClick={download}>{downloading ? "Menyiapkan…" : "Unduh Excel"}</Button>
          </>
        )}
      />

      <DataState loading={dashboard.loading} error={dashboard.error} onRetry={dashboard.reload}>
        {data && (
          <div className={`grid gap-5 transition-opacity ${dashboard.refreshing ? "opacity-60" : ""}`} aria-busy={dashboard.refreshing}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                icon={Wallet}
                tone="green"
                label="Pemasukan"
                value={formatRupiah(total.revenue)}
                note={`${date === today ? "Sementara, dari" : "Dari"} ${total.sentReports} laporan terkirim`}
              />
              <StatCard
                icon={ReceiptText}
                tone="red"
                label="Pengeluaran"
                value={formatRupiah(total.expenses)}
                note={data.topExpense ? `Terbesar: ${data.topExpense.name}, ${formatRupiah(data.topExpense.amount)}` : "Belum ada pengeluaran tercatat"}
              />
              <StatCard
                icon={ClipboardCheck}
                tone="yellow"
                label="Laporan masuk"
                value={`${sentBranches}/${data.branches.length}`}
                note={sentBranches === data.branches.length ? "Semua cabang sudah kirim" : `${data.branches.length - sentBranches} cabang belum kirim`}
              >
                <ReportBar branches={data.branches} />
              </StatCard>
              <StatCard
                icon={ShoppingBag}
                tone="blue"
                label="Total pesanan"
                value={formatCount(total.orders)}
                note={total.orders ? `${formatPercent(total.ojolOrders / total.orders)} lewat ojol` : "Belum ada pesanan"}
              />
            </div>

            <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
              <Card title="Status laporan cabang" description={date === today ? "Ingatkan PIC yang belum kirim lewat WhatsApp." : formatLongDate(date)}>
                {data.branches.length
                  ? <BranchStatusList branches={data.branches} date={date} />
                  : <EmptyState title="Belum ada cabang" action={<Button size="sm" to="/admin/accounts">Tambah cabang</Button>} />}
              </Card>
              <div className="grid gap-5">
                <Card title={hasPanel ? "Chat WhatsApp" : "Perlu dibalas di WhatsApp"}>
                  <div className="flex items-center justify-between gap-4">
                    <p className="flex items-center gap-3">
                      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-pill-green-bg text-pill-green"><MessageCircle className="size-5" /></span>
                      {hasPanel ? <span className="text-sm">Lihat dan balas chat pelanggan.</span> : (
                        <>
                          <span className="text-3xl font-bold tabular">{waiting ?? "—"}</span>
                          <span className="text-[13px] text-dash-muted">percakapan</span>
                        </>
                      )}
                    </p>
                    <Button size="sm" variant="primary" to="/admin/whatsapp">Buka</Button>
                  </div>
                </Card>
                <Card title="Selisih stok" description="Stok fisik yang beda dari hitungan.">
                  {data.stockIssues.length ? (
                    <ul className="grid gap-3 text-sm">
                      {data.stockIssues.map((issue) => (
                        <li key={`${issue.branchName}-${issue.material}`} className="grid gap-0.5">
                          <span className="flex justify-between gap-3">
                            <span className="font-semibold">{issue.branchName}: {issue.material}</span>
                            <span className="text-dash-danger tabular">{issue.difference > 0 ? "+" : ""}{formatQuantity(issue.difference, issue.unit)}</span>
                          </span>
                          {issue.reason && <span className="text-[13px] text-dash-muted">{issue.reason}</span>}
                        </li>
                      ))}
                    </ul>
                  ) : <p className="flex items-center gap-2 text-sm text-dash-muted"><PackageCheck aria-hidden="true" className="size-4" />Tidak ada selisih stok.</p>}
                </Card>
              </div>
            </div>

            <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
              <WeekChart week={data.week} date={date} today={today} />
              <ForecastCard branches={data.branches} />
            </div>
          </div>
        )}
      </DataState>
    </>
  );
}
