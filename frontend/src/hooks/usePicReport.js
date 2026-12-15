import { createContext, useContext } from "react";

// Diisi oleh PicLayout, jadi semua langkah membaca dan mengubah laporan yang sama.
export const PicReportContext = createContext(null);

export default function usePicReport() {
  return useContext(PicReportContext);
}
