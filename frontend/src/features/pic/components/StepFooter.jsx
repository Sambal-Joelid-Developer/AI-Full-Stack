import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ChevronLeft, ChevronRight, Save } from "lucide-react";
import { REPORT_STEPS } from "../../../data/reportSteps";
import usePicReport from "../../../hooks/usePicReport";

export default function StepFooter({ step }) {
  const navigate = useNavigate();
  const { stepProblems, locked, saving, saveDraft } = usePicReport();
  const [showProblems, setShowProblems] = useState(false);

  const previousStep = REPORT_STEPS[step - 2];
  const nextStep = REPORT_STEPS[step];
  // Laporan yang sudah terkunci cukup dibaca, jadi tidak perlu ditagih kelengkapannya.
  const problems = locked ? [] : stepProblems[step];

  async function goNext() {
    if (problems.length > 0) {
      setShowProblems(true);
      return;
    }

    if (await saveDraft()) navigate(nextStep.path);
  }

  return (
    <>
      {showProblems && problems.length > 0 && (
        <div className="buka-feedback-banner buka-feedback-banner--error" role="alert">
          <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
          <ul className="space-y-1">
            {problems.map((problem) => <li key={problem}>{problem}</li>)}
          </ul>
        </div>
      )}

      <footer className="kiriman-nav-footer">
        {previousStep && (
          <Link className="kiriman-back-btn" to={previousStep.path}>
            <ChevronLeft size={16} />
            Kembali ke {previousStep.name}
          </Link>
        )}

        <div className="ml-auto flex flex-wrap justify-end gap-3">
          {!locked && (
            <button type="button" className="buka-draft-btn" disabled={saving} onClick={saveDraft}>
              <Save size={16} />
              {saving ? "Menyimpan..." : "Simpan draf"}
            </button>
          )}

          <button type="button" className="pic-button kirim-button-red" onClick={goNext}>
            Lanjut ke {nextStep.name}
            <ChevronRight size={17} />
          </button>
        </div>
      </footer>
    </>
  );
}
