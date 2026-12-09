import { createInitialClosing } from "../data/closingData";

// Mode mock aktif secara default dan memakai draft milik sesi browser.
export const USE_MOCK = import.meta.env.VITE_CLOSING_USE_MOCK !== "false";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1")
  .replace(/\/+$/, "");
const SECTIONS = ["orders", "stocks", "deliveries", "expenses"];

function validateClosingData(data) {
  if (!SECTIONS.every((section) => Array.isArray(data?.[section]))) {
    throw new Error("Format data Closing tidak sesuai.");
  }

  return data;
}

async function request(endpoint, { method = "GET", body, signal } = {}) {
  const token = localStorage.getItem("sj_token");
  if (!token) throw new Error("Sesi login tidak tersedia.");

  const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_BASE_URL}${endpoint}`, { method, body, headers, signal });

  if (response.status === 401) throw new Error("Sesi login berakhir. Silakan login ulang.");
  if (response.status === 403) throw new Error("Anda tidak memiliki akses laporan ini.");

  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message || "Terjadi kesalahan pada server.");

  return result;
}

// Kontrak sementara: backend mencari laporan berdasarkan cabang dari JWT dan tanggal operasional.
export async function getClosingReport({ reportDate, draftKey, signal }) {
  signal?.throwIfAborted();

  if (USE_MOCK) {
    const stored = sessionStorage.getItem(draftKey);
    return {
      idReport: null,
      draft: stored ? validateClosingData(JSON.parse(stored)) : createInitialClosing(),
    };
  }

  const result = await request(`/reports/closing?date=${encodeURIComponent(reportDate)}`, { signal });
  if (!result?.data?.id_report) throw new Error("Laporan harian belum tersedia.");

  return {
    idReport: result.data.id_report,
    draft: validateClosingData(result.data.closing),
  };
}

export async function saveClosingReport({ idReport, draftKey, draft }) {
  validateClosingData(draft);

  if (USE_MOCK) {
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
    return;
  }

  if (!idReport) throw new Error("ID laporan belum tersedia.");

  // PATCH hanya menyimpan draft. Backend wajib memeriksa kepemilikan laporan.
  return request(`/reports/${encodeURIComponent(idReport)}/closing`, {
    method: "PATCH",
    body: JSON.stringify({ closing: draft }),
  });
}
