
import { useEffect, useState } from "react";

import {
  USE_MOCK,
  getClosingReport,
  saveClosingReport,
} from "../services/closingService";

// Custom hook untuk mengelola data dan penyimpanan Closing.
// Komponen UI tidak perlu mengetahui sumber datanya.
export default function useClosingReport({
  reportDate,
  draftKey,
}) {
  const [report, setReport] = useState(null);
  const [savedDraft, setSavedDraft] = useState(null);

  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const draft = report?.draft ?? null;
  const idReport = report?.idReport ?? null;

  const loading = !report && !loadError;
  const isDirty = draft !== savedDraft;

  // ====================================================
  // LOAD DATA
  // Dipanggil ketika halaman Closing pertama kali dibuka.
  // ====================================================

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadReport() {
      try {
        const result = await getClosingReport({
          reportDate,
          draftKey,
          signal: controller.signal,
        });

        if (!active) return;

        setReport(result);
        setSavedDraft(result.draft);
        setLoadError("");
      } catch (error) {
        if (!active || error.name === "AbortError") return;

        setLoadError(error.message);
      }
    }

    loadReport();

    // Mencegah update state setelah halaman ditutup.
    return () => {
      active = false;
      controller.abort();
    };
  }, [reportDate, draftKey]);

  // ====================================================
  // UPDATE SECTION
  // Memperbarui bagian laporan tanpa mengubah bagian lain.
  // ====================================================

  function updateSection(section, value) {
    setSaveError("");

    setReport((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        draft: {
          ...previous.draft,
          [section]: value,
        },
      };
    });
  }

  // ====================================================
  // AUTOSAVE MOCK
  // Penyimpanan sementara untuk pengembangan frontend.
  // ====================================================

  useEffect(() => {
    if (!USE_MOCK || !draft || draft === savedDraft) {
      return;
    }

    let active = true;

    saveClosingReport({
      idReport,
      draftKey,
      draft,
    })
      .then(() => {
        if (!active) return;

        setSavedDraft(draft);
        setSaveError("");
      })
      .catch((error) => {
        if (active) setSaveError(error.message);
      });

    return () => {
      active = false;
    };
  }, [draft, savedDraft, draftKey, idReport]);

  // ====================================================
  // SAVE MANUAL
  // Digunakan tombol Simpan Draft.
  // ====================================================

  async function saveDraft() {
    if (!draft || saving) return;

    setSaving(true);
    setSaveError("");

    try {
      await saveClosingReport({
        idReport,
        draftKey,
        draft,
      });

      setSavedDraft(draft);
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  }

  // Status penyimpanan untuk ditampilkan pada halaman.
  let saveStatus = "Draft siap";

  if (saveError) {
    saveStatus = "Gagal menyimpan";
  } else if (saving) {
    saveStatus = "Sedang menyimpan...";
  } else if (isDirty) {
    saveStatus = "Perubahan belum tersimpan";
  } else if (USE_MOCK) {
    saveStatus = "Draft lokal";
  } else {
    saveStatus = "Data tersinkronisasi";
  }

  return {
    draft,
    idReport,
    loading,
    saving,
    loadError,
    saveError,
    saveStatus,
    isDirty,
    updateSection,
    saveDraft,
  };
}
