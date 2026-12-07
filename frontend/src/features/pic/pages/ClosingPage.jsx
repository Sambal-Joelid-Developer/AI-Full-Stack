import { useState } from "react";
import {
  Save,
  CheckCircle2,
  Info,
  AlertCircle,
} from "lucide-react";

import PicLayout from "../components/PicLayout";

import {
  OrdersSection,
  StockSection,
  IncomeSection,
  ExpenseSection,
} from "../components/ClosingSections";

import useClosingReport from "../hooks/useClosingReport";
import { USE_MOCK } from "../services/closingService";

import "./ClosingPage.css";

const SECTION_LINKS = [
  { letter: "A", label: "Pesanan pelanggan", id: "pesanan" },
  { letter: "B", label: "Stok akhir", id: "stok" },
  { letter: "C", label: "Pemasukan", id: "pemasukan" },
  { letter: "D", label: "Pengeluaran", id: "pengeluaran" },
];

// Mengambil identitas pengguna dari sesi login.
function getCurrentUser() {
  try {
    return JSON.parse(
      localStorage.getItem("sj_user") || "null",
    );
  } catch {
    return null;
  }
}

// Menyediakan tanggal tampilan dan tanggal untuk API.
function getReportDates() {
  const now = new Date();

  return {
    label: new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(now),

    // Format YYYY-MM-DD untuk kebutuhan database dan API.
    value: new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now),
  };
}

// Key khusus draft lokal selama pengembangan.
// TODO: Gunakan id_report dan id_user setelah
// integrasi autentikasi serta laporan selesai.
function getDraftKey(user, reportDate) {
  return [
    "sj_closing_draft",
    user?.id_user || user?.nama_lengkap || "unknown",
    user?.id_store || "unknown",
    reportDate,
  ].join(":");
}

// ======================================================
// HALAMAN UTAMA PIC - CLOSING
// ======================================================

export default function ClosingPage() {
  const [user] = useState(getCurrentUser);
  const [reportDates] = useState(getReportDates);

  const draftKey = getDraftKey(
    user,
    reportDates.value,
  );

  // Seluruh pengelolaan data dipindahkan ke custom hook.
  const {
    draft,
    loading,
    saving,
    loadError,
    saveError,
    saveStatus,
    isDirty,
    updateSection,
    saveDraft,
  } = useClosingReport({
    reportDate: reportDates.value,
    draftKey,
  });

  return (
    <PicLayout
      activeStep={3}
      user={user}
      reportDate={reportDates.label}
    >
      {/* Banner halaman Closing */}
      <header className="pic-closing-banner">
        <div className="pic-banner-content">
          <span className="pic-banner-eyebrow">
            Langkah 3 dari 4
          </span>

          <h1>Closing</h1>

          <p>
            Isi saat toko tutup. Pemakaian stok dihitung
            otomatis dari pesanan.
          </p>
        </div>

        <div className="pic-banner-info">
          {/* Label dummy otomatis hilang dalam API mode. */}
          {USE_MOCK && (
            <span className="pic-demo-label">
              <Info size={16} />
              Angka di halaman ini contoh
            </span>
          )}

          {!loading && !loadError && (
            <span className="pic-save-status" role="status">
              {saveError || isDirty || saving ? (
                <Info size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}

              {saveStatus}
            </span>
          )}
        </div>

        {!loading && !loadError && (
          <nav
            className="pic-section-navigation"
            aria-label="Bagian Closing"
          >
            {SECTION_LINKS.map((section) => (
              <a
                href={`#${section.id}`}
                key={section.id}
              >
                <span>{section.letter}</span>
                {section.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* Loading state ketika mengambil data. */}
      {loading && (
        <section className="pic-card" role="status">
          <h2 className="pic-section-title">
            Memuat laporan Closing...
          </h2>

          <p className="pic-description">
            Sedang mengambil data laporan harian.
          </p>
        </section>
      )}

      {/* Error state ketika data gagal dimuat. */}
      {loadError && (
        <section className="pic-card" role="alert">
          <AlertCircle size={24} color="#dc2626" />

          <h2 className="pic-section-title">
            Gagal memuat laporan
          </h2>

          <p className="pic-description">
            {loadError}
          </p>

          <button
            type="button"
            className="pic-button pic-button-outline"
            onClick={() => window.location.reload()}
          >
            Coba lagi
          </button>
        </section>
      )}

      {/* Data hanya ditampilkan setelah berhasil dimuat. */}
      {!loading && !loadError && draft && (
        <>
          <div className="pic-sections">
            <OrdersSection
              orders={draft.orders}
              onChange={(value) =>
                updateSection("orders", value)
              }
            />

            <StockSection
              stocks={draft.stocks}
              orders={draft.orders}
              onChange={(value) =>
                updateSection("stocks", value)
              }
            />

            <IncomeSection
              orders={draft.orders}
              deliveries={draft.deliveries}
              onChange={(value) =>
                updateSection("deliveries", value)
              }
            />

            <ExpenseSection
              expenses={draft.expenses}
              onChange={(value) =>
                updateSection("expenses", value)
              }
            />
          </div>

          <footer className="pic-closing-footer">
            <button
              type="button"
              className="pic-button pic-button-outline"
              disabled={saving}
              onClick={saveDraft}
            >
              <Save size={18} />

              {saving
                ? "Menyimpan..."
                : "Simpan Draft"}
            </button>

            {/* TODO: Hubungkan ke halaman Kirim Laporan
                setelah route dan validasi tersedia. */}
            <button
              type="button"
              className="pic-button pic-button-green"
              disabled
            >
              Lanjut ke Kirim Laporan
            </button>

            {saveError && (
              <p className="pic-description" role="alert">
                {saveError}
              </p>
            )}

            <p className="pic-description">
              {USE_MOCK
                ? "Mode pengembangan: data disimpan sementara pada sesi browser."
                : "Pastikan perubahan telah disimpan sebelum meninggalkan halaman."}
            </p>
          </footer>
        </>
      )}
    </PicLayout>
  );
}
