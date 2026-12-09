import { useState } from "react";
import { AlertCircle, Save } from "lucide-react";
import ClosingBanner from "../components/ClosingBanner";
import PicLayout from "../components/PicLayout";
import { ExpenseSection, IncomeSection, OrdersSection, StockSection } from "../components/ClosingSections";
import useClosingReport from "../hooks/useClosingReport";
import { USE_MOCK } from "../services/closingService";
import { getClosingContext } from "../utils/closingContext";
import "./ClosingPage.css";

export default function ClosingPage() {
  const [{ user, reportDate, dateLabel, draftKey }] = useState(getClosingContext);
  const {
    draft, loading, loadError, retryLoad,
    saving, saveError, saveStatus, isDirty, updateSection, saveDraft,
  } = useClosingReport({ reportDate, draftKey });

  return (
    <PicLayout activeStep={3} user={user} reportDate={dateLabel}>
      <ClosingBanner
        showMock={USE_MOCK}
        showDetails={Boolean(draft)}
        saveStatus={saveStatus}
        hasUnsavedChanges={Boolean(saveError || isDirty || saving)}
      />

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
            onClick={retryLoad}
          >
            Coba lagi
          </button>
        </section>
      )}

      {draft && (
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
            {/* Aktifkan setelah route Kirim Laporan dan validasi tersedia. */}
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
