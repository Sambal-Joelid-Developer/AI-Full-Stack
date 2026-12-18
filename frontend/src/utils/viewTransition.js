import { flushSync } from "react-dom";

// Bungkus perubahan state dengan View Transitions API: kartu yang tetap ada meluncur ke posisi barunya,
// yang baru muncul pelan. Browser lama dan pengguna yang minta gerak dikurangi langsung dapat hasil akhirnya.
export function runViewTransition(update) {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (typeof document.startViewTransition !== "function" || reduced) {
    update();
    return;
  }
  // flushSync supaya DOM sudah berubah saat browser mengambil "foto sesudah"
  document.startViewTransition(() => flushSync(update));
}
