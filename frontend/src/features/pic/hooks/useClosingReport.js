import { useEffect, useState } from "react";
import { USE_MOCK, getClosingReport, saveClosingReport } from "../services/closingService";

function getSaveStatus({ saveError, saving, isDirty }) {
  if (saveError) return "Gagal menyimpan";
  if (saving) return "Sedang menyimpan...";
  if (isDirty) return "Perubahan belum tersimpan";
  return USE_MOCK ? "Draft lokal" : "Data tersinkronisasi";
}

export default function useClosingReport({ reportDate, draftKey }) {
  const [snapshot, setSnapshot] = useState(null);
  const [attempt, setAttempt] = useState(0);

  // Hasil request lama tidak boleh mengubah draft dari tanggal atau sesi lain.
  const requestKey = JSON.stringify([reportDate, draftKey, attempt]);
  const current = snapshot?.requestKey === requestKey ? snapshot : null;
  const draft = current?.draft ?? null;
  const savedDraft = current?.savedDraft ?? null;
  const idReport = current?.idReport ?? null;
  const loadError = current?.loadError ?? "";
  const saveError = current?.saveError ?? "";
  const saving = current?.saving ?? false;
  const isDirty = draft !== savedDraft;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    getClosingReport({ reportDate, draftKey, signal }).then(
      (report) => {
        if (!signal.aborted) {
          setSnapshot({ requestKey, ...report, savedDraft: report.draft });
        }
      },
      (error) => {
        if (!signal.aborted) setSnapshot({ requestKey, loadError: error.message });
      },
    );

    return () => controller.abort();
  }, [reportDate, draftKey, requestKey]);

  // Autosave hanya untuk sesi browser dalam mode mock.
  useEffect(() => {
    if (!USE_MOCK || !draft || !isDirty) return undefined;

    let active = true;
    saveClosingReport({ idReport, draftKey, draft }).then(
      () => {
        if (active) {
          setSnapshot((previous) => previous?.requestKey === requestKey
            ? { ...previous, savedDraft: draft, saveError: "" }
            : previous);
        }
      },
      (error) => {
        if (active) {
          setSnapshot((previous) => previous?.requestKey === requestKey
            ? { ...previous, saveError: error.message }
            : previous);
        }
      },
    );

    return () => { active = false; };
  }, [draft, isDirty, idReport, draftKey, requestKey]);

  function updateCurrent(update) {
    setSnapshot((previous) => previous?.requestKey === requestKey ? update(previous) : previous);
  }

  function updateSection(section, value) {
    updateCurrent((previous) => ({
      ...previous,
      draft: { ...previous.draft, [section]: value },
      saveError: "",
    }));
  }

  async function saveDraft() {
    if (!draft || saving) return;

    updateCurrent((previous) => ({ ...previous, saving: true, saveError: "" }));

    try {
      await saveClosingReport({ idReport, draftKey, draft });
      // Tandai salinan yang dikirim. Edit baru selama request tetap belum tersimpan.
      updateCurrent((previous) => ({ ...previous, savedDraft: draft, saving: false }));
    } catch (error) {
      updateCurrent((previous) => ({ ...previous, saveError: error.message, saving: false }));
    }
  }

  return {
    draft,
    loading: current === null,
    loadError,
    retryLoad: () => setAttempt((previous) => previous + 1),
    saving,
    saveError,
    saveStatus: getSaveStatus({ saveError, saving, isDirty }),
    isDirty,
    updateSection,
    saveDraft,
  };
}
