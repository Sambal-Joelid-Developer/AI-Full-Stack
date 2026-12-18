import { useCallback, useEffect, useRef, useState } from "react";

const EMPTY = { data: undefined, error: null };

// Mengambil data dari server. Kalau interval diisi, data diambil ulang berkala selama tab browser dibuka,
// jadi pesan atau laporan baru muncul sendiri tanpa muat ulang halaman.
// key: ubah nilainya (misalnya tanggal atau ID) untuk mengambil data yang lain.
// keepPrevious: data lama tetap tampil selama data untuk key baru dimuat, supaya filter tidak berkedip.
export default function useApi(load, { key = "", interval = null, enabled = true, keepPrevious = false } = {}) {
  const [state, setState] = useState({ key: null, ...EMPTY });
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(load);
  const keyRef = useRef(key);

  useEffect(() => {
    loadRef.current = load;
    keyRef.current = key;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    let stopped = false;
    let timer;
    let controller;

    async function run() {
      clearTimeout(timer);
      if (interval && document.hidden) return;
      controller?.abort();
      controller = new AbortController();

      try {
        const data = await loadRef.current({ signal: controller.signal });
        if (!stopped) setState({ key, data, error: null });
      } catch (error) {
        if (stopped || controller.signal.aborted) return;
        // Saat diambil berkala, data terakhir tetap ditampilkan kalau sekali gagal.
        setState((previous) => ({
          key, data: previous.key === key ? previous.data : undefined, error: error.message,
        }));
      }
      if (!stopped && interval) timer = setTimeout(run, interval);
    }

    const resume = () => { if (!document.hidden) run(); };
    run();
    if (interval) document.addEventListener("visibilitychange", resume);

    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [key, interval, enabled, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const update = useCallback((change) => setState((previous) => (
    previous.key === keyRef.current && previous.data !== undefined ? { ...previous, data: change(previous.data) } : previous
  )), []);

  const fresh = state.key === key;
  let shown = EMPTY;
  if (fresh && enabled) shown = state;
  else if (keepPrevious && enabled) shown = { data: state.data, error: null };

  return {
    data: shown.data,
    error: shown.data === undefined ? shown.error : null,
    staleError: shown.data === undefined ? null : shown.error,
    loading: enabled && shown.data === undefined && !shown.error,
    refreshing: enabled && !fresh && shown.data !== undefined,
    reload,
    update,
  };
}
