import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createEmptyReport } from "../data/closingData";
import { getClosingReport, saveClosingReport, submitClosingReport } from "../services/closingService";
import { formatTime, getOperationalDate } from "../utils/reportDate";
import { getStepProblems } from "../utils/reportProgress";

const AUTOSAVE_DELAY = 1000;

// Isi laporan harian satu tanggal. Dipasang sekali di PicLayout dan dipakai bersama keempat langkah.
export default function useClosingReport(user) {
  const [reportDate, setReportDate] = useState(() => getOperationalDate());
  const [snapshot, setSnapshot] = useState(null);
  const [attempt, setAttempt] = useState(0);

  // ID laporan dan nomor versi dari penyimpanan terakhir.
  const savedReport = useRef({});
  // Simpanan diantrekan supaya isian lama tidak pernah menimpa isian yang lebih baru.
  const saveQueue = useRef(Promise.resolve());

  // Hasil request lama tidak boleh mengubah isian tanggal lain.
  const requestKey = `${reportDate}:${attempt}`;
  const current = snapshot?.requestKey === requestKey ? snapshot : null;
  const draft = current?.draft ?? null;
  const isDirty = draft !== (current?.savedDraft ?? null);
  const locked = current?.status === "submitted" || Boolean(current?.submitting);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    getClosingReport({ reportDate, signal }).then(
      ({ idReport, version, draft: storedDraft, ...report }) => {
        if (signal.aborted) return;

        const loadedDraft = storedDraft ?? createEmptyReport({
          time: reportDate === getOperationalDate() ? formatTime() : "",
          staff: user.nama_lengkap,
        });
        savedReport.current = { idReport, version };
        setSnapshot({ ...report, requestKey, draft: loadedDraft, savedDraft: loadedDraft });
      },
      (error) => {
        if (!signal.aborted) setSnapshot({ requestKey, loadError: error.message });
      },
    );

    return () => controller.abort();
  }, [user, reportDate, requestKey]);

  function updateCurrent(update) {
    setSnapshot((previous) => previous?.requestKey === requestKey
      ? { ...previous, ...update(previous) }
      : previous);
  }

  function updateSection(section, value) {
    if (locked) return;

    updateCurrent((previous) => ({
      draft: { ...previous.draft, [section]: value },
      saveError: null,
    }));
  }

  // Untuk isian bawaan yang dipasang halaman, bukan diketik PIC. Kalau belum ada isian lain, bawaan ini tidak dianggap
  // perubahan, jadi membuka halaman saja tidak membuat laporan kosong di server.
  function applyDefault(section, value) {
    if (locked) return;

    updateCurrent((previous) => {
      const next = { ...previous.draft, [section]: value };
      return previous.draft === previous.savedDraft ? { draft: next, savedDraft: next } : { draft: next };
    });
  }

  // Mengembalikan true kalau isian terakhir sudah aman tersimpan.
  async function saveDraft() {
    if (!isDirty || locked) return true;

    const saving = saveQueue.current.then(async () => {
      const { savedAt, ...report } = await saveClosingReport({
        reportDate, draft, ...savedReport.current,
      });
      savedReport.current = report;
      return savedAt;
    });
    saveQueue.current = saving.catch(() => {});
    updateCurrent(() => ({ saving: true, saveError: null }));

    try {
      const savedAt = await saving;
      // Tandai salinan yang dikirim. Edit baru selama request tetap belum tersimpan.
      updateCurrent(() => ({ savedDraft: draft, savedAt, saving: false }));
      return true;
    } catch (saveError) {
      updateCurrent(() => ({ saving: false, saveError }));
      return false;
    }
  }

  async function submitReport() {
    if (!(await saveDraft())) return;

    updateCurrent(() => ({ submitting: true, submitError: "" }));
    try {
      const { submittedAt } = await submitClosingReport(savedReport.current);
      updateCurrent(() => ({ status: "submitted", submittedAt, submitting: false }));
    } catch (error) {
      updateCurrent(() => ({ submitting: false, submitError: error.message }));
    }
  }

  async function changeDate(date) {
    const saved = await saveDraft();
    if (saved) setReportDate(date);
    return saved;
  }

  const retryLoad = () => setAttempt((previous) => previous + 1);

  // Admin bisa membuka kunci laporan kapan saja, jadi dicek lagi tiap PIC kembali ke halaman ini.
  const isSubmitted = current?.status === "submitted";
  useEffect(() => {
    if (!isSubmitted) return undefined;

    const controller = new AbortController();
    const { signal } = controller;

    async function checkLock() {
      if (document.hidden) return;

      const latest = await getClosingReport({ reportDate, signal }).catch(() => null);
      // Kalau PIC sudah pindah tanggal, hasilnya diabaikan supaya isian barunya tidak ikut dimuat ulang.
      if (!signal.aborted && latest && latest.status !== "submitted") retryLoad();
    }

    document.addEventListener("visibilitychange", checkLock, { signal });
    return () => controller.abort();
  }, [isSubmitted, reportDate]);

  // Simpan otomatis sebentar setelah PIC berhenti mengetik. Kalau gagal, tunggu ketikan berikutnya.
  const autosave = useEffectEvent(() => { saveDraft(); });
  const canAutosave = isDirty && !current?.saving && !current?.saveError;
  useEffect(() => {
    if (!canAutosave) return undefined;

    const timer = setTimeout(autosave, AUTOSAVE_DELAY);
    return () => clearTimeout(timer);
  }, [draft, canAutosave]);

  useEffect(() => () => autosave(), []);

  // Peringatan bawaan browser kalau tab ditutup sebelum isian tersimpan.
  useEffect(() => {
    if (!isDirty) return undefined;

    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  return {
    ...current,
    user,
    reportDate,
    draft,
    loading: current === null,
    retryLoad,
    isDirty,
    locked,
    stepProblems: draft && getStepProblems(draft, current.yesterdayStocks),
    updateSection,
    applyDefault,
    saveDraft,
    submitReport,
    changeDate,
  };
}
