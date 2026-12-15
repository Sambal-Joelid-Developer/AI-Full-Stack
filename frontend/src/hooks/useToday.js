import { useSyncExternalStore } from "react";
import { getOperationalDate } from "../utils/reportDate";

function subscribe(onChange) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

// Tanggal operasional hari ini. Dicek lagi tiap tab dibuka kembali, misalnya keesokan harinya.
export default function useToday() {
  return useSyncExternalStore(subscribe, () => getOperationalDate());
}
