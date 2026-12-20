import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarClock, Copy, RefreshCw } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import { DataState, EmptyState } from "../../../components/dashboard/Feedback";
import { compactInputClass } from "../../../components/dashboard/Field";
import PageHeader from "../../../components/dashboard/PageHeader";
import useApi from "../../../hooks/useApi";
import useToast from "../../../hooks/useToast";
import { getForecast, getModelForecast } from "../../../services/adminApi";
import { getOperationalDate, shiftDate } from "../../../utils/reportDate";
import { formatLongDate, formatQuantity } from "../../../utils/reportFormatters";
import { EvaluationCard, RecommendationTable, UsageChart } from "../components/ForecastParts";
import ModelForecastCard from "../components/ModelForecastCard";

function warehouseText({ branchName, materials }) {
  const tomorrow = formatLongDate(shiftDate(getOperationalDate(), 1));
  const needed = materials.filter(({ suggestion }) => suggestion > 0);
  return [
    `Kiriman stok untuk Cabang ${branchName}, ${tomorrow}:`,
    ...(needed.length ? needed.map(({ name, suggestion, unit }) => `- ${name}: ${formatQuantity(suggestion, unit)}`) : ["Semua bahan masih cukup."]),
    "Dihitung dari rata-rata pemakaian 28 hari terakhir.",
  ].join("\n");
}

function NotReady({ data }) {
  const progress = Math.min(data.availableDays / data.minimumDays, 1);
  return (
    <Card>
      <EmptyState icon={CalendarClock} title={`Rata-rata 28 hari ${data.branchName} belum bisa dihitung`}>
        Baru {data.availableDays} dari {data.minimumDays} hari laporan terkirim dalam 28 hari terakhir. Rekomendasi kiriman muncul sendiri setelah cukup.
      </EmptyState>
      <div role="progressbar" aria-label="Laporan yang sudah terkumpul" aria-valuemin={0} aria-valuemax={data.minimumDays} aria-valuenow={data.availableDays} className="mx-auto mb-4 h-2 max-w-xs overflow-hidden rounded-full bg-dash-head">
        <div className="h-full rounded-full bg-chart-actual" style={{ width: `${progress * 100}%` }} />
      </div>
    </Card>
  );
}

export default function AdminForecastPage() {
  const toast = useToast();
  // Cabang disimpan di alamat (?cabang=), supaya tombol di dashboard bisa langsung membuka cabangnya.
  const [params, setParams] = useSearchParams();
  const branchId = params.get("cabang") ?? "";
  const [material, setMaterial] = useState(null);
  const forecast = useApi(({ signal }) => getForecast({ signal, branchId: branchId || undefined }), { key: branchId, keepPrevious: true });
  const data = forecast.data;
  // Dimuat terpisah supaya halaman tidak ikut menunggu kalau layanan AI baru bangun.
  const model = useApi(({ signal }) => getModelForecast({ signal, branchId: branchId || undefined }), { key: branchId });

  function reload() {
    forecast.reload();
    model.reload();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(warehouseText(data));
      toast("Daftar kiriman disalin. Tinggal tempel di chat gudang.");
    } catch {
      toast("Browser tidak mengizinkan menyalin. Pilih teks tabel secara manual.", "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Prediksi & Rekomendasi"
        description="Perkiraan kebutuhan stok dari model AI untuk Cervino, dan rata-rata pemakaian 28 hari terakhir untuk semua cabang."
        actions={(
          <>
            <label className="flex items-center gap-2 text-[13px] font-semibold">
              Cabang
              <select value={data?.branchId ?? branchId} onChange={(event) => { setParams({ cabang: event.target.value }, { replace: true }); setMaterial(null); }} className={compactInputClass}>
                {(data?.branches ?? []).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <Button icon={RefreshCw} onClick={reload} disabled={forecast.loading || model.loading}>Hitung ulang</Button>
          </>
        )}
      />

      <div className="grid gap-5">
        <ModelForecastCard key={branchId} forecast={model} />
        <DataState loading={forecast.loading} error={forecast.error} onRetry={forecast.reload}>
          {data && (
            <div className={`grid gap-5 transition-opacity ${forecast.refreshing ? "opacity-60" : ""}`} aria-busy={forecast.refreshing}>
              {!data.ready || !data.materials.length ? <NotReady data={data} /> : (
                <>
                  <UsageChart materials={data.materials} selected={material} onSelect={setMaterial} />
                  <Card
                    title="Rekomendasi besok"
                    description={`Laporan terakhir ${formatLongDate(data.lastReportDate)}. Saran kirim dibulatkan ke atas supaya stok tidak kurang.`}
                    actions={<Button variant="primary" icon={Copy} onClick={copy}>Salin untuk dikirim ke gudang</Button>}
                    bodyClassName="p-0 pb-2 pt-4"
                  >
                    <RecommendationTable materials={data.materials} />
                  </Card>
                </>
              )}
            </div>
          )}
        </DataState>
        <EvaluationCard />
      </div>
    </>
  );
}
