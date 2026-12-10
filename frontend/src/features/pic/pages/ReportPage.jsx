import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Check, CheckCircle2, Send } from "lucide-react";
import PicLayout from "../components/PicLayout";
import useClosingReport from "../hooks/useClosingReport";
import { USE_MOCK } from "../services/closingService";
import { getClosingContext } from "../utils/closingContext";
import "./ClosingPage.css";
import "./ReportPage.css";

const formatRupiah = (amount) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export default function KirimLaporanPage() {
  const navigate = useNavigate();
  const [{ user, reportDate, dateLabel, draftKey }] = useState(getClosingContext);
  const { draft, loading, loadError, retryLoad, saveDraft } = useClosingReport({
    reportDate,
    draftKey,
  });

  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Hitung ringkasan otomatis dari draft Closing
  const summary = useMemo(() => {
    if (!draft) return null;

    const orders = draft.orders || [];
    const deliveries = draft.deliveries || [];
    const expenses = draft.expenses || [];
    const stocks = draft.stocks || [];

    const directIncome = orders.reduce(
      (sum, item) => sum + (Number(item.total) || Number(item.amount) || 0),
      0
    );
    const ojolOrdersCount = deliveries.reduce(
      (sum, d) => sum + (Number(d.count) || Number(d.orders) || 0),
      0
    );
    const ojolIncome = deliveries.reduce(
      (sum, d) => sum + (Number(d.gross) || Number(d.amount) || 0),
      0
    );
    const totalExpense = expenses.reduce(
      (sum, e) => sum + (Number(e.amount) || Number(e.nominal) || 0),
      0
    );

    const stockRows = stocks.map((s) => {
      const opening = Number(s.opening ?? s.stokAwal ?? 0);
      const incoming = Number(s.incoming ?? s.kiriman ?? 0);
      const used = Number(s.used ?? s.terpakai ?? 0);
      const expected = s.expected ?? opening + incoming - used;
      const actual = Number(s.actual ?? s.stokAkhir ?? expected);
      const diff = actual - expected;
      const reason = (s.reason || s.catatan || "").trim();

      return {
        id: s.id || s.name,
        name: s.name || s.nama,
        unit: s.unit || s.satuan || "",
        used,
        actual,
        diff,
        reason,
      };
    });

    const unexplainedDiffs = stockRows.filter((row) => row.diff !== 0 && !row.reason);
    const explainedDiffs = stockRows.filter((row) => row.diff !== 0 && row.reason);

    return {
      directOrdersCount: orders.length,
      ojolOrdersCount,
      directIncome,
      ojolIncome,
      totalExpense,
      expenseCount: expenses.length,
      stockRows,
      unexplainedDiffs,
      explainedDiffs,
    };
  }, [draft]);

  const canSubmit =
    Boolean(draft) &&
    confirmed &&
    summary?.unexplainedDiffs.length === 0 &&
    !submitting &&
    !submitted;

  const handleFinalSubmit = async () => {
    if (!canSubmit) return;
    setSubmitError("");

    try {
      setSubmitting(true);
      // Simpan perubahan draft terakhir sebelum submit final
      await saveDraft();

      if (!USE_MOCK) {
        const token = localStorage.getItem("sj_token");
        const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
        const response = await fetch(`${apiUrl}/reports/submit`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            report_date: reportDate,
            id_store: user?.id_store,
            summary,
            draft,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.message || "Gagal mengirim laporan ke Admin Pusat.");
        }
      }

      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || "Terjadi kesalahan saat mengirim laporan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PicLayout activeStep={4} user={user} reportDate={dateLabel}>
      {/* Banner Header Hijau (Langkah 4 dari 4) */}
      <header className="pic-hero-banner">
        <div className="pic-hero-banner__copy">
          <span className="pic-hero-banner__step">Langkah 4 dari 4</span>
          <h1 className="pic-hero-banner__title">Kirim Laporan Harian</h1>
          <p className="pic-hero-banner__subtitle">
            Cek sekali lagi. Setelah dikirim, laporan langsung masuk ke Admin Pusat.
          </p>
        </div>

      </header>

      {loading && (
        <section className="pic-card" role="status">
          <h2 className="pic-section-title">Memuat ringkasan laporan...</h2>
          <p className="pic-description">Sedang menyiapkan data Buka Toko, Kiriman, dan Closing.</p>
        </section>
      )}

      {loadError && (
        <section className="pic-card" role="alert">
          <AlertCircle size={24} color="#dc2626" />
          <h2 className="pic-section-title">Gagal memuat ringkasan laporan</h2>
          <p className="pic-description">{loadError}</p>
          <button type="button" className="pic-button pic-button-outline" onClick={retryLoad}>
            Coba lagi
          </button>
        </section>
      )}

      {draft && summary && (
        <div className="pic-sections">
          {/* Card 1: Checklist 4 Tahap Operasional */}
          <section className="pic-card kirim-checklist-card">
            <h2 className="pic-section-title">Kelengkapan Laporan Hari Ini</h2>
            <ul className="kirim-checklist">
              <li className="kirim-checklist__item">
                <span className="kirim-checklist__icon">
                  <Check size={16} strokeWidth={3} />
                </span>
                <div className="kirim-checklist__info">
                  <strong>Buka Toko</strong>
                  <span>Stok awal {summary.stockRows.length} bahan tercatat</span>
                </div>
                <button
                  type="button"
                  className="kirim-edit-link"
                  onClick={() => navigate("/pic/buka-toko")}
                >
                  Ubah
                </button>
              </li>

              <li className="kirim-checklist__item">
                <span className="kirim-checklist__icon">
                  <Check size={16} strokeWidth={3} />
                </span>
                <div className="kirim-checklist__info">
                  <strong>Kiriman</strong>
                  <span>Data kiriman bahan baku cabang tercatat</span>
                </div>
                <button
                  type="button"
                  className="kirim-edit-link"
                  onClick={() => navigate("/pic/kiriman")}
                >
                  Ubah
                </button>
              </li>

              <li className="kirim-checklist__item">
                <span className="kirim-checklist__icon">
                  <Check size={16} strokeWidth={3} />
                </span>
                <div className="kirim-checklist__info">
                  <strong>Closing</strong>
                  <span>
                    {summary.directOrdersCount} pesanan, pemasukan ojol, {summary.expenseCount}{" "}
                    pengeluaran, stok akhir
                  </span>
                </div>
                <button
                  type="button"
                  className="kirim-edit-link"
                  onClick={() => navigate("/pic/closing")}
                >
                  Ubah
                </button>
              </li>

              <li className="kirim-checklist__item">
                <span
                  className={`kirim-checklist__icon${
                    summary.unexplainedDiffs.length > 0 ? " is-warning" : ""
                  }`}
                >
                  <Check size={16} strokeWidth={3} />
                </span>
                <div className="kirim-checklist__info">
                  <strong>
                    {summary.unexplainedDiffs.length > 0
                      ? "Ada selisih stok belum dijelaskan"
                      : "Selisih stok sudah dijelaskan"}
                  </strong>
                  <span>
                    {summary.unexplainedDiffs.length > 0
                      ? `${summary.unexplainedDiffs.map((d) => d.name).join(", ")} perlu keterangan di halaman Closing`
                      : summary.explainedDiffs.length > 0
                      ? summary.explainedDiffs
                          .map((d) => `${d.name}: ${d.reason}`)
                          .join(" · ")
                      : "Semua stok fisik sesuai dengan catatan sistem"}
                  </span>
                </div>
                <button
                  type="button"
                  className="kirim-edit-link"
                  onClick={() => navigate("/pic/closing")}
                >
                  Ubah
                </button>
              </li>
            </ul>
          </section>

          {/* Card 2: 4 Kartu Metrik Ringkasan */}
          <section className="kirim-metrics-grid" aria-label="Ringkasan transaksi harian">
            <article className="kirim-metric-card kirim-metric-card--green">
              <span className="kirim-metric-card__label">Total pesanan</span>
              <strong className="kirim-metric-card__value">
                {summary.directOrdersCount + summary.ojolOrdersCount} pesanan
              </strong>
              <span className="kirim-metric-card__sub">
                {summary.directOrdersCount} langsung · {summary.ojolOrdersCount} ojol
              </span>
            </article>

            <article className="kirim-metric-card">
              <span className="kirim-metric-card__label">Pemasukan langsung</span>
              <strong className="kirim-metric-card__value">
                {formatRupiah(summary.directIncome)}
              </strong>
              <span className="kirim-metric-card__sub">Tunai, QRIS, transfer</span>
            </article>

            <article className="kirim-metric-card">
              <span className="kirim-metric-card__label">Pemasukan ojol</span>
              <strong className="kirim-metric-card__value">
                {formatRupiah(summary.ojolIncome)}
              </strong>
              <span className="kirim-metric-card__sub">Sebelum potongan aplikasi</span>
            </article>

            <article className="kirim-metric-card">
              <span className="kirim-metric-card__label">Pengeluaran</span>
              <strong className="kirim-metric-card__value kirim-metric-card__value--red">
                {formatRupiah(summary.totalExpense)}
              </strong>
              <span className="kirim-metric-card__sub">{summary.expenseCount} catatan</span>
            </article>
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
                      <td>
                        <strong>{row.name}</strong>
                      </td>
                      <td>
                        {row.used} {row.unit}
                      </td>
                      <td>
                        <strong>
                          {row.actual} {row.unit}
                        </strong>
                      </td>
                      <td>
                        {row.diff === 0
                          ? "Pas"
                          : `Selisih ${Math.abs(row.diff)} ${row.unit}${
                              row.reason ? `, ${row.reason}` : " (belum dijelaskan)"
                            }`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Card 4: Panel Konfirmasi & Submit ke Admin Pusat */}
          <footer className="kirim-submit-panel">
            {submitted ? (
              <div className="kirim-success-box" role="status">
                <CheckCircle2 size={22} color="#14532d" />
                <div>
                  <strong>Laporan berhasil dikirim ke Admin Pusat!</strong>
                  <p>
                    Sistem telah membuat ringkasan otomatis untuk cabang{" "}
                    {user?.nama_cabang || "Anda"}.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <label className="kirim-confirm-check">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  <span>
                    Saya menyatakan seluruh data pemasukan, pengeluaran, dan stok akhir sudah sesuai
                    dengan catatan fisik hari ini.
                  </span>
                </label>

                {summary.unexplainedDiffs.length > 0 && (
                  <p className="kirim-warning-text" role="alert">
                    Lengkapi alasan selisih stok di halaman Closing sebelum mengirim laporan.
                  </p>
                )}

                {submitError && (
                  <p className="kirim-warning-text" role="alert">
                    {submitError}
                  </p>
                )}

                <div className="kirim-submit-actions">
                  <button
                    type="button"
                    className="pic-button kirim-button-red"
                    disabled={!canSubmit}
                    onClick={handleFinalSubmit}
                  >
                    <Send size={17} />
                    {submitting ? "Mengirim Laporan..." : "Kirim Laporan ke Admin Pusat"}
                  </button>

                  <button
                    type="button"
                    className="kirim-back-link"
                    onClick={() => navigate("/pic/closing")}
                  >
                    Kembali ubah Closing
                  </button>
                </div>

                <p className="pic-description">
                  Setelah dikirim, sistem membuat ringkasan otomatis untuk Admin. Kalau ternyata ada
                  yang salah, minta Admin Pusat membuka laporan untuk diperbaiki.
                </p>
              </>
            )}
          </footer>
        </div>
      )}
    </PicLayout>
  );
}