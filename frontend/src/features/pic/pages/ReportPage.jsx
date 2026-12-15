import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Check, CheckCircle2, Send } from "lucide-react";
import ReportStep from "../components/ReportStep";
import { REPORT_STEPS } from "../../../data/reportSteps";
import usePicReport from "../../../hooks/usePicReport";
import { USE_MOCK } from "../../../services/closingService";
import { formatNumber, formatRupiah, isBlank, summarizeReport } from "../../../utils/closingCalculations";
import { formatTime } from "../../../utils/reportDate";
import "./ReportPage.css";

const CLOSING = REPORT_STEPS[2];

function describeDifference({ difference, unit, reason }) {
  const amount = `${difference < 0 ? "Kurang" : "Lebih"} ${formatNumber(Math.abs(difference))} ${unit}`;
  return `${amount}, ${isBlank(reason) ? "belum dijelaskan" : reason}`;
}

function getStepSummaries({ opening, stocks, stockDeliveries }, { orderCount, expenseCount }) {
  return {
    1: `Buka jam ${opening.time.replace(":", ".")}, dijaga ${opening.staff}. Stok awal ${stocks.length} bahan tercatat.`,
    2: stockDeliveries.length ? `${stockDeliveries.length} kiriman tercatat.` : "Tidak ada kiriman hari ini.",
    3: `${orderCount} pesanan, ${expenseCount} pengeluaran, dan stok akhir tercatat.`,
  };
}

function ChecklistItem({ title, isComplete, path, linkLabel, children }) {
  const Icon = isComplete ? Check : AlertCircle;

  return (
    <li className="kirim-checklist__item">
      <span className={`kirim-checklist__icon${isComplete ? "" : " is-warning"}`}>
        <Icon size={16} strokeWidth={3} aria-label={isComplete ? "Lengkap" : "Belum lengkap"} />
      </span>
      <div className="kirim-checklist__info">
        <strong>{title}</strong>
        <span>{children}</span>
      </div>
      <Link className="kirim-edit-link" to={path} aria-label={`${linkLabel} ${title}`}>{linkLabel}</Link>
    </li>
  );
}

function MetricCard({ label, value, note, cardClass = "", valueClass = "" }) {
  return (
    <article className={`kirim-metric-card ${cardClass}`}>
      <span className="kirim-metric-card__label">{label}</span>
      <strong className={`kirim-metric-card__value ${valueClass}`}>{value}</strong>
      <span className="kirim-metric-card__sub">{note}</span>
    </article>
  );
}

function SubmittedBox({ submittedAt }) {
  return (
    <div className="kirim-success-box" role="status">
      <CheckCircle2 size={22} color="#14532d" className="shrink-0" aria-hidden="true" />
      <div>
        <strong>
          {USE_MOCK
            ? "Laporan selesai diisi dan dikunci."
            : `Laporan terkirim ke Admin Pusat jam ${formatTime(submittedAt).replace(":", ".")}.`}
        </strong>
        <p>
          {USE_MOCK
            ? "Untuk sementara laporan baru tersimpan di browser ini dan belum masuk ke Admin Pusat."
            : "Kalau ada yang salah, minta Admin Pusat membuka laporan ini untuk diperbaiki."}
        </p>
      </div>
    </div>
  );
}

function SubmitPanel({ isComplete }) {
  const { submitReport, submitting, submitError } = usePicReport();
  const [confirmed, setConfirmed] = useState(false);

  return (
    <>
      <label className="kirim-confirm-check">
        <input
          type="checkbox"
          checked={confirmed}
          disabled={submitting}
          onChange={(event) => setConfirmed(event.target.checked)}
        />
        <span>
          Saya menyatakan seluruh data pemasukan, pengeluaran, dan stok akhir sudah sesuai
          dengan catatan fisik hari ini.
        </span>
      </label>

      {!isComplete && (
        <p className="kirim-warning-text">
          Laporan belum bisa dikirim. Lengkapi dulu bagian yang bertanda merah di atas.
        </p>
      )}

      {submitError && <p className="kirim-warning-text" role="alert">{submitError}</p>}

      <div className="kirim-submit-actions">
        <button
          type="button"
          className="pic-button kirim-button-red"
          disabled={!confirmed || !isComplete || submitting}
          onClick={submitReport}
        >
          <Send size={17} />
          {submitting ? "Mengirim laporan..." : "Kirim Laporan ke Admin Pusat"}
        </button>

        <Link className="kirim-back-link" to={CLOSING.path}>Kembali ke Closing</Link>
      </div>

      <p className="pic-description">
        Setelah dikirim, laporan terkunci. Kalau ternyata ada yang salah, minta Admin Pusat
        membuka laporan untuk diperbaiki.
      </p>
    </>
  );
}

function ReportReview() {
  const { draft, status, submittedAt, stepProblems } = usePicReport();
  const summary = summarizeReport(draft);
  const stepSummaries = getStepSummaries(draft, summary);
  const differences = summary.stockRows.filter(({ difference }) => difference);
  const isSubmitted = status === "submitted";
  const linkLabel = isSubmitted ? "Lihat" : "Ubah";

  return (
    <>
      {/* Card 1: Checklist Tahap Operasional */}
      <section className="pic-card">
        <h2 className="pic-section-title">Kelengkapan Laporan</h2>
        <ul className="kirim-checklist">
          {Object.entries(stepProblems).map(([id, problems]) => {
            const { name, path } = REPORT_STEPS[id - 1];
            const isComplete = problems.length === 0;

            return (
              <ChecklistItem key={id} title={name} isComplete={isComplete} path={path} linkLabel={linkLabel}>
                {isComplete ? stepSummaries[id] : problems.join(" ")}
              </ChecklistItem>
            );
          })}

          {differences.length > 0 && (
            <ChecklistItem
              title="Selisih stok"
              isComplete={differences.every(({ reason }) => !isBlank(reason))}
              path={CLOSING.path}
              linkLabel={linkLabel}
            >
              {differences.map((row) => `${row.name}: ${describeDifference(row)}`).join(" · ")}
            </ChecklistItem>
          )}
        </ul>
      </section>

      {/* Card 2: 4 Kartu Metrik Ringkasan */}
      <section className="kirim-metrics-grid" aria-label="Ringkasan transaksi harian">
        <MetricCard
          label="Total pesanan"
          value={`${summary.orderCount + summary.ojolOrderCount} pesanan`}
          note={`${summary.orderCount} langsung · ${summary.ojolOrderCount} ojol`}
          cardClass="kirim-metric-card--green"
        />
        <MetricCard
          label="Pemasukan langsung"
          value={formatRupiah(summary.directIncome)}
          note="Tunai, QRIS, transfer"
        />
        <MetricCard
          label="Pemasukan ojol"
          value={formatRupiah(summary.ojolIncome)}
          note="Sebelum potongan aplikasi"
        />
        <MetricCard
          label="Pengeluaran"
          value={formatRupiah(summary.expenseTotal)}
          note={`${summary.expenseCount} catatan`}
          valueClass="kirim-metric-card__value--red"
        />
      </section>

      {/* Card 3: Tabel Ringkasan Stok Akhir */}
      <section className="pic-card">
        <h2 className="pic-section-title">Rekap Stok Akhir Bahan Baku</h2>
        <div className="kirim-stock-table-wrap">
          <table className="kirim-stock-table">
            <thead>
              <tr>
                <th>Bahan</th>
                <th>Terpakai</th>
                <th>Stok Akhir</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {summary.stockRows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.name}</strong></td>
                  <td>{row.used === null ? "—" : `${formatNumber(row.used)} ${row.unit}`}</td>
                  <td>
                    <strong>{isBlank(row.actual) ? "—" : `${formatNumber(row.actual)} ${row.unit}`}</strong>
                  </td>
                  <td>
                    {row.difference === null && "—"}
                    {row.difference === 0 && "Pas"}
                    {row.difference ? describeDifference(row) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Card 4: Panel Konfirmasi & Submit ke Admin Pusat */}
      <footer className="kirim-submit-panel">
        {isSubmitted
          ? <SubmittedBox submittedAt={submittedAt} />
          : <SubmitPanel isComplete={Object.values(stepProblems).every(({ length }) => length === 0)} />}
      </footer>
    </>
  );
}

export default function ReportPage() {
  return (
    <ReportStep step={4}>
      <ReportReview />
    </ReportStep>
  );
}
