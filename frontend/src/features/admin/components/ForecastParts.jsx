import BarChart from "../../../components/dashboard/BarChart";
import Card from "../../../components/dashboard/Card";
import ChartLegend from "../../../components/dashboard/ChartLegend";
import DataTable from "../../../components/dashboard/DataTable";
import StatusPill from "../../../components/dashboard/StatusPill";
import Tabs from "../../../components/dashboard/Tabs";
import { FORECAST_EVALUATION } from "../../../data/forecastEvaluation";
import { formatLongDate, formatQuantity, formatShortDate } from "../../../utils/reportFormatters";

const decimal = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const percent = new Intl.NumberFormat("id-ID", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function UsageChart({ materials, selected, onSelect }) {
  const material = materials.find(({ name }) => name === selected) ?? materials[0];
  const short = (value) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(value);
  const data = [
    ...material.history.map(({ date, used }) => ({
      key: date, label: formatLongDate(date), short: formatShortDate(date), value: used, tone: "actual", detail: "terpakai",
    })),
    ...material.forecast.map(({ date, value }) => ({
      key: `p-${date}`, label: formatLongDate(date), short: formatShortDate(date), value, tone: "forecast", detail: "perkiraan",
    })),
  ];

  return (
    <Card title={`Pemakaian ${material.name.toLocaleLowerCase("id-ID")}`} description={`14 hari terakhir dan perkiraan 7 hari ke depan, dalam ${material.unit}. Hari tanpa laporan dibiarkan kosong.`}>
      <div className="grid gap-4">
        <Tabs label="Pilih bahan" value={material.name} onChange={onSelect} tabs={materials.map(({ name }) => ({ id: name, label: name }))} />
        <ChartLegend items={[{ tone: "actual", label: "Terpakai" }, { tone: "forecast", label: "Perkiraan" }]} />
        <BarChart
          label={`Pemakaian ${material.name} 14 hari terakhir dan perkiraan 7 hari`}
          data={data}
          format={(value) => `${short(value)} ${material.unit}`}
          minWidth="40rem"
        />
      </div>
    </Card>
  );
}

const COLUMNS = [
  { key: "name", header: "Bahan", className: "font-semibold" },
  { key: "remaining", header: "Sisa malam ini", align: "right", render: ({ remaining, unit }) => formatQuantity(remaining, unit) },
  { key: "average", header: "Perkiraan kebutuhan", align: "right", render: ({ average, unit }) => formatQuantity(average, unit) },
  { key: "suggestion", header: "Perlu dikirim", align: "right", className: "font-semibold", render: ({ suggestion, unit }) => formatQuantity(suggestion, unit) },
  {
    key: "status", header: "Status",
    render: ({ suggestion }) => (suggestion > 0 ? <StatusPill tone="red">Perlu restock</StatusPill> : <StatusPill tone="green">Cukup</StatusPill>),
  },
];

export function RecommendationTable({ materials }) {
  return <DataTable label="Rekomendasi stok besok" columns={COLUMNS} rows={materials.map((item) => ({ ...item, id: item.name }))} minWidth="36rem" />;
}

// usesModel: model AI sedang dipakai di halaman ini. Kalau tidak, hasil ujinya tetap tampil tanpa keterangan dipakai.
export function EvaluationCard({ usesModel }) {
  const { source, models } = FORECAST_EVALUATION;

  return (
    <Card title="Hasil uji model" description={models.length ? source : undefined}>
      {models.length ? (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            {models.map(({ id, name, mae, wape, usedFor, isAiModel }) => (
              <div key={id} className="rounded-xl border border-dash-line p-4">
                <dt className="text-sm font-semibold text-dash-ink">
                  {name}
                  {(usesModel || !isAiModel) && <span className="ml-2 text-xs font-medium text-pill-yellow">untuk {usedFor}</span>}
                </dt>
                <dd className="mt-3 grid grid-cols-2 gap-2 text-xs text-dash-muted">
                  <span>MAE<strong className="block text-xl font-bold text-dash-ink tabular">{decimal.format(mae)}</strong></span>
                  <span>WAPE<strong className="block text-xl font-bold text-dash-ink tabular">{percent.format(wape)}</strong></span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-dash-muted">
            MAE adalah rata-rata meleset per hari dalam satuan bahan, WAPE adalah persentase meleset dari total pemakaian. Makin kecil makin baik.
            Selisih keduanya kecil, jadi cabang yang belum punya model tetap layak memakai rata-rata 28 hari.
          </p>
        </>
      ) : (
        <p className="text-sm text-dash-muted">Hasil uji belum ada.</p>
      )}
    </Card>
  );
}
