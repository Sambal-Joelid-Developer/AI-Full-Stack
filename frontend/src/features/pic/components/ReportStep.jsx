import { AlertCircle } from "lucide-react";
import { REPORT_STEPS } from "../../../data/reportSteps";
import usePicReport from "../../../hooks/usePicReport";
import ReportNotices from "./ReportNotices";
import SaveStatus from "./SaveStatus";
import StepFooter from "./StepFooter";

// Kerangka yang sama untuk keempat langkah: judul, keadaan memuat/gagal, isi, dan tombol lanjut.
export default function ReportStep({ step, banner, children }) {
  const { draft, loading, loadError, retryLoad } = usePicReport();
  const { title, description } = REPORT_STEPS[step - 1];
  const isLastStep = step === REPORT_STEPS.length;

  return (
    <>
      {banner ?? (
        <header className="pic-hero-banner">
          <div className="pic-hero-banner__copy">
            <span className="pic-hero-banner__step">Langkah {step} dari {REPORT_STEPS.length}</span>
            <h1 className="pic-hero-banner__title">{title}</h1>
            <p className="pic-hero-banner__subtitle">{description}</p>
          </div>

          <SaveStatus />
        </header>
      )}

      {loading && (
        <section className="pic-card" role="status">
          <h2 className="pic-section-title">Memuat laporan...</h2>
          <p className="pic-description">Sedang mengambil isi laporan harian cabang.</p>
        </section>
      )}

      {loadError && (
        <section className="pic-card" role="alert">
          <AlertCircle size={24} color="#dc2626" aria-hidden="true" />
          <h2 className="pic-section-title">Gagal memuat laporan</h2>
          <p className="pic-description">{loadError}</p>
          <button type="button" className="pic-button pic-button-outline" onClick={retryLoad}>
            Coba lagi
          </button>
        </section>
      )}

      {draft && (
        <div className="pic-sections">
          <ReportNotices showLocked={!isLastStep} />
          {children}
          {!isLastStep && <StepFooter step={step} />}
        </div>
      )}
    </>
  );
}
