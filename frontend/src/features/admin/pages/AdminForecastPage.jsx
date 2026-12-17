import { useState } from "react";
import { Copy, Info, Sparkles } from "lucide-react";
import AdminLayout from "../components/AdminLayout";
import { forecastExample } from "../../../data/mockForecast";

const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
const panel = "rounded-xl border border-[#d9d0b7] bg-[#fcfaf0] p-4 shadow-[0_4px_0_#d9d0b7] sm:p-5";
const title = "font-heading text-base font-extrabold sm:text-lg";
const quantity = (value, unit) => `${number.format(value)} ${unit}`;

const recommendations = forecastExample.map((item) => ({
  ...item,
  tomorrow: item.forecast[0],
  weeklyTotal: item.forecast.reduce((sum, value) => sum + value, 0),
  restock: Math.max(0, item.forecast[0] - item.stock),
}));

function ForecastChart({ selected, onSelect }) {
  const values = [...selected.actual, ...selected.forecast];
  const ceiling = Math.max(...values, 1) * 1.12;

  return (
    <section className={panel} aria-labelledby="forecast-chart-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="forecast-chart-title" className={title}>Pemakaian {selected.name.toLowerCase()}</h2>
          <p className="mt-1 text-arang/75">14 hari terakhir dan 7 hari ke depan · {selected.unit}</p>
        </div>
        <div role="group" aria-label="Pilih bahan untuk grafik" className="flex flex-wrap gap-2">
          {forecastExample.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected.id === item.id}
              onClick={() => onSelect(item.id)}
              className={`rounded-md border px-3 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-joelid ${selected.id === item.id
                ? "border-green-joelid bg-green-joelid text-white shadow-[0_3px_0_#064d2b]"
                : "border-[#d9d0b7] shadow-[0_3px_0_#d9d0b7] hover:bg-yellow-joelid/15"}`}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5"><i className="size-3 rounded-sm bg-green-joelid" /> Terpakai</span>
        <span className="flex items-center gap-1.5"><i className="size-3 rounded-sm border border-dashed border-arang bg-yellow-joelid" /> Prediksi</span>
      </div>
      <div className="mt-4 overflow-x-auto pb-1" tabIndex={0} role="region" aria-label="Grafik tanggal 6 sampai 26 November 2026">
        <ol className="grid min-w-[40rem] grid-cols-[repeat(21,minmax(0,1fr))] gap-1">
          {values.map((value, index) => {
            const predicted = index >= selected.actual.length;
            const day = index + 6;
            return (
              <li key={day} className="text-center" title={`${day} November · ${quantity(value, selected.unit)}`}>
                <span className="sr-only">{day} November, {predicted ? "prediksi" : "terpakai"}, {quantity(value, selected.unit)}</span>
                <div aria-hidden="true" className="flex h-45 flex-col justify-end border-b border-[#d9d0b7]">
                  <span className="mb-1 text-[0.75em]">{number.format(value)}</span>
                  <div
                    className={predicted ? "rounded-t-sm border border-dashed border-[#8a6200] bg-yellow-joelid" : "rounded-sm bg-green-joelid"}
                    style={{ height: `${value / ceiling * 100}%` }}
                  />
                </div>
                <span className="mt-1.5 block text-[0.75em]" aria-hidden="true">{day}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function RestockTable() {
  const [copyMessage, setCopyMessage] = useState("");

  async function copyRestock() {
    const lines = recommendations
      .filter((item) => item.restock > 0)
      .map((item) => `- ${item.name}: ${quantity(item.restock, item.unit)}`);

    try {
      await navigator.clipboard.writeText(["DATA CONTOH", "Saran restock Cervino · 20 November 2026", ...lines].join("\n"));
      setCopyMessage("Saran restock contoh disalin.");
    } catch {
      setCopyMessage("Gagal menyalin. Jumlah restock bisa disalin dari tabel.");
    }
  }

  return (
    <section className={`${panel} border-green-joelid shadow-none`} aria-labelledby="forecast-restock-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="forecast-restock-title" className={title}>Saran restock</h2>
          <p className="mt-1 text-arang/75">Jumat, 20 November 2026 · berdasarkan simulasi stok akhir 19 November</p>
        </div>
        <button type="button" onClick={copyRestock} className="inline-flex items-center gap-2 rounded-lg border border-green-joelid px-3 py-2 font-semibold text-green-joelid hover:bg-green-joelid/10">
          <Copy className="size-4" aria-hidden="true" /> Salin saran restock
        </button>
      </div>
      <p role="status" className="mt-2 text-xs text-arang/75">{copyMessage}</p>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel saran restock">
        <table className="w-full min-w-[36rem] text-left">
          <thead className="border-b-2 border-[#d9d0b7]">
            <tr>
              <th scope="col" className="p-2">Bahan</th>
              <th scope="col" className="p-2 text-right">Stok akhir</th>
              <th scope="col" className="p-2 text-right">Prediksi besok</th>
              <th scope="col" className="p-2 text-right">Total 7 hari</th>
              <th scope="col" className="p-2 text-right">Saran kirim</th>
              <th scope="col" className="p-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {recommendations.map((item) => (
              <tr key={item.id} className="border-b border-[#ede7d8]">
                <th scope="row" className="p-2">{item.name}</th>
                <td className="p-2 text-right">{quantity(item.stock, item.unit)}</td>
                <td className="p-2 text-right">{quantity(item.tomorrow, item.unit)}</td>
                <td className="p-2 text-right">{quantity(item.weeklyTotal, item.unit)}</td>
                <td className="p-2 text-right font-bold">{quantity(item.restock, item.unit)}</td>
                <td className="p-2">
                  <span className={`inline-block whitespace-nowrap rounded-md px-2 py-1 ${item.restock ? "bg-red-100 text-red-800" : "bg-green-100 text-green-900"}`}>
                    {item.restock > 0 ? "Perlu restock" : "Cukup"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function AdminForecastPage({ adminName }) {
  const [selectedId, setSelectedId] = useState(forecastExample[0].id);
  const [sessionName] = useState(() => {
    if (adminName) return adminName;
    const name = JSON.parse(localStorage.getItem("sj_user"))?.nama_lengkap;
    return typeof name === "string" && name.trim() ? name.trim() : "Admin Pusat";
  });
  const selected = recommendations.find((item) => item.id === selectedId);
  const peak = Math.max(...selected.forecast);
  const peakDay = 20 + selected.forecast.indexOf(peak);

  return (
    <AdminLayout adminName={sessionName} showMascot={false}>
      <header className="relative isolate flex min-h-[clamp(10.75rem,16.9vw,15.25rem)] flex-wrap items-center justify-between gap-3 overflow-hidden rounded-xl border border-arang/20 bg-green-joelid px-[clamp(1rem,2.3vw,2rem)] py-5 text-white shadow-[0_6px_0_var(--color-yellow-500)]">
        <div aria-hidden="true" className="pointer-events-none absolute -top-[70%] left-[43%] -z-10 aspect-square w-[30%] rounded-full border-[clamp(1rem,2.6vw,2.375rem)] border-yellow-joelid/15" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-[8%] -bottom-[60%] -z-10 aspect-square w-[22%] rounded-full border-[clamp(1rem,2.6vw,2.375rem)] border-yellow-joelid/10" />
        <div>
          <h1 className="font-heading text-[clamp(1.5rem,3vw,2.75rem)] leading-tight font-extrabold">Prediksi &amp; Rekomendasi</h1>
          <p className="mt-2 text-white/90">Perkiraan kebutuhan bahan baku Cabang Cervino.</p>
        </div>
        <span className="rounded-md bg-amber-50 px-3 py-2 font-semibold text-amber-900">Data contoh</span>
      </header>

      <div className={`${panel} flex items-start gap-3`}>
        <Info className="size-5 shrink-0 text-green-joelid" aria-hidden="true" />
        <p><strong>Pratinjau Cervino.</strong> Angka pemakaian, prediksi, dan saran kirim di bawah adalah simulasi.</p>
      </div>

      <ForecastChart selected={selected} onSelect={setSelectedId} />
      <RestockTable />

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-yellow-joelid bg-[#fff6d5] p-4 sm:p-5">
          <h2 className={`${title} flex items-center gap-3`}>
            <span className="grid size-9 place-items-center rounded-full bg-green-joelid text-yellow-joelid"><Sparkles className="size-4" aria-hidden="true" /></span>
            Catatan dari AI
          </h2>
          <p className="mt-3 leading-relaxed">
            Dalam simulasi ini, kebutuhan {selected.name.toLowerCase()} paling tinggi pada <strong>{peakDay} November</strong>, sekitar <strong>{quantity(peak, selected.unit)}</strong>.
            {selected.restock > 0
              ? ` Untuk besok, contoh saran kirimnya ${quantity(selected.restock, selected.unit)}.`
              : " Stok akhir dalam contoh cukup untuk besok."}
          </p>
          <p className="mt-3 text-xs text-arang/75">Catatan ini dirangkum dari angka simulasi.</p>
        </section>
        <section className={panel}>
          <h2 className={title}>Seberapa bisa dipercaya?</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-[#e3f1dc] p-3">
              <p>Model ensemble v2</p>
              <p className="mt-1 font-bold">MAE 5,085<br />WAPE 25,9%</p>
            </div>
            <div className="rounded-xl bg-[#f1ebdf] p-3">
              <p>Rata-rata 28 hari</p>
              <p className="mt-1 font-bold">MAE 5,187<br />WAPE 26,4%</p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-arang/75">Angka dari laporan evaluasi Cervino, Oktober 2026. Selisihnya kecil dan belum menunjukkan keunggulan yang meyakinkan.</p>
        </section>
      </div>
    </AdminLayout>
  );
}
