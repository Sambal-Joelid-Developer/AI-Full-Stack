import { useState } from "react";
import { Lightbulb } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import DataTable from "../../../components/dashboard/DataTable";
import { ErrorState, LoadingState } from "../../../components/dashboard/Feedback";
import StatusPill from "../../../components/dashboard/StatusPill";
import { formatCount, formatLongDate } from "../../../utils/reportFormatters";

const FIRST_ROWS = 10;
const decimal = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

const COLUMNS = [
  { key: "name", header: "Menu", className: "font-semibold" },
  { key: "prediction", header: "Perkiraan terpakai", align: "right", render: ({ prediction }) => decimal.format(prediction) },
  { key: "suggestion", header: "Siapkan", align: "right", className: "font-semibold", render: ({ suggestion }) => formatCount(suggestion) },
  {
    key: "note", header: "Catatan",
    render: ({ oftenOut, fromModel }) => {
      if (oftenOut) return <StatusPill tone="red">Sering habis</StatusPill>;
      return fromModel ? <StatusPill tone="green">Normal</StatusPill> : <StatusPill>Di luar model</StatusPill>;
    },
  },
];

function Summary({ summary }) {
  return (
    <div className="rounded-xl border border-dash-accent bg-pill-yellow-bg/60 p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-dash-ink">
        <Lightbulb aria-hidden="true" className="size-4 shrink-0 text-pill-yellow" />
        {summary.byGemini ? "Ringkasan dari Gemini" : "Ringkasan otomatis"}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-dash-ink">{summary.text}</p>
      <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm leading-relaxed text-dash-ink">
        {summary.recommendations.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}

// Asal angkanya ditulis lengkap, supaya Admin tahu prediksi ini untuk tanggal berapa dan dihitung dari data apa.
function Source({ data }) {
  const range = `${formatLongDate(data.from)} sampai ${formatLongDate(data.to)}`;
  return (
    <div className="grid gap-1.5 text-xs leading-relaxed text-dash-muted">
      {!data.usesModel && <p className="font-semibold text-pill-red">Modelnya sedang tidak bisa dipakai, jadi layanan AI memakai rata-rata 28 hari.</p>}
      {data.source === "reports" ? (
        <p>Dihitung dari laporan Cervino di website, {range}.</p>
      ) : (
        <p>
          Dihitung dari catatan harian Cervino yang disusun tim Data Science, {range}. Catatan yang kosong ({formatCount(data.estimatedRows)} dari {formatCount(data.totalRows)}) diisi perkiraan.
          Tanggalnya maju sendiri setelah laporan di website lengkap {data.requiredDays} hari berurutan untuk {data.items.length} menu, sekarang baru {data.reportDays} dari {data.requiredDays} hari.
        </p>
      )}
      <p>Angka Siapkan adalah kebutuhan sehari penuh dan belum dikurangi sisa stok. Menu di luar model memakai nilai tengah 28 hari.</p>
    </div>
  );
}

export default function ModelForecastCard({ forecast }) {
  const [showAll, setShowAll] = useState(false);
  const { data, error, loading, refreshing, reload } = forecast;
  const ready = !loading && !refreshing && !error && data;

  return (
    <Card
      title="Prediksi model AI"
      description={ready && data.supported ? `Perkiraan pemakaian Cabang ${data.branchName} untuk ${formatLongDate(data.date)}.` : undefined}
    >
      {error && <ErrorState message={error} onRetry={reload} />}
      {!error && !ready && <LoadingState label="Menghubungi layanan AI. Kalau sudah lama tidak dipakai, bisa sampai satu menit." />}
      {ready && !data.supported && (
        <p className="text-sm text-dash-muted">Modelnya baru dilatih dengan data Cervino. Cabang {data.branchName} memakai rata-rata pemakaian 28 hari di bawah ini.</p>
      )}
      {ready && data.supported && (
        <div className="grid gap-4">
          {data.summary && <Summary summary={data.summary} />}
          <DataTable
            label="Prediksi model AI per menu"
            columns={COLUMNS}
            rows={(showAll ? data.items : data.items.slice(0, FIRST_ROWS)).map((item) => ({ ...item, id: item.name }))}
            minWidth="32rem"
          />
          {data.items.length > FIRST_ROWS && (
            <Button size="sm" className="justify-self-center" onClick={() => setShowAll((value) => !value)}>
              {showAll ? `Tampilkan ${FIRST_ROWS} teratas` : `Tampilkan ${data.items.length} menu`}
            </Button>
          )}
          <Source data={data} />
        </div>
      )}
    </Card>
  );
}
