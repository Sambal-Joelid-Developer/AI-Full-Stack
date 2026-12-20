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

const getColumns = (usesModel) => [
  { key: "name", header: "Menu", className: "font-semibold" },
  { key: "prediction", header: "Perkiraan terpakai", align: "right", render: ({ prediction }) => decimal.format(prediction) },
  { key: "suggestion", header: "Siapkan", align: "right", className: "font-semibold", render: ({ suggestion }) => formatCount(suggestion) },
  {
    key: "note", header: "Catatan",
    render: ({ oftenOut, fromModel }) => {
      if (oftenOut) return <StatusPill tone="red">Sering habis</StatusPill>;
      return usesModel && !fromModel ? <StatusPill>Di luar model</StatusPill> : <StatusPill tone="green">Normal</StatusPill>;
    },
  },
];

function Summary({ summary }) {
  return (
    <div className="rounded-xl border border-dash-accent bg-pill-yellow-bg/60 p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-dash-ink">
        <Lightbulb aria-hidden="true" className="size-4 shrink-0 text-pill-yellow" />
        {summary.source === "gemini" ? "Ringkasan dari Gemini" : "Ringkasan dari AI"}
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
      {!data.usesModel && <p>Angkanya dari rata-rata pemakaian 28 hari terakhir, bukan dari model AI.</p>}
      {data.source === "reports" ? (
        <p>Dihitung dari laporan Cervino di website, {range}.</p>
      ) : (
        <p>
          Dihitung dari catatan harian Cervino yang disusun tim Data Science, {range}. Catatan yang kosong ({formatCount(data.estimatedRows)} dari {formatCount(data.totalRows)}) diisi perkiraan.
          Tanggalnya maju sendiri setelah laporan di website lengkap {data.requiredDays} hari berurutan untuk {data.items.length} menu, sekarang baru {data.reportDays} dari {data.requiredDays} hari.
        </p>
      )}
      <p>Angka Siapkan adalah kebutuhan sehari penuh dan belum dikurangi sisa stok.{data.usesModel && " Menu di luar model memakai nilai tengah 28 hari."}</p>
    </div>
  );
}

export default function ModelForecastCard({ forecast }) {
  const [showAll, setShowAll] = useState(false);
  const { data, error, loading, refreshing, reload } = forecast;
  const ready = !loading && !refreshing && !error && data;
  // Rata-rata 28 hari tidak boleh disebut model AI.
  const title = ready && data.usesModel ? "Prediksi model AI" : "Perkiraan kebutuhan stok";

  return (
    <Card
      title={title}
      description={ready && data.supported ? `Perkiraan pemakaian Cabang ${data.branchName} untuk ${formatLongDate(data.date)}.` : undefined}
    >
      {error && <ErrorState message={error} onRetry={reload} />}
      {!error && !ready && <LoadingState label="Menyiapkan perkiraan dan ringkasan AI." />}
      {ready && !data.supported && (
        <div className="grid gap-4">
          {data.summary && <Summary summary={data.summary} />}
          <p className="text-sm text-dash-muted">Perkiraan per menu baru ada untuk Cervino. Cabang {data.branchName} memakai rata-rata pemakaian 28 hari di bawah ini.</p>
        </div>
      )}
      {ready && data.supported && (
        <div className="grid gap-4">
          {data.summary && <Summary summary={data.summary} />}
          <DataTable
            label={`${title} per menu`}
            columns={getColumns(data.usesModel)}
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
