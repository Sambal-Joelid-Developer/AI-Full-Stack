import { isBlank, toNumber } from "../utils/closingCalculations";
import { shiftDate } from "../utils/reportDate";

// Selama tabel laporan belum ada di database, isian disimpan di browser (mode lokal).
export const USE_MOCK = import.meta.env.VITE_CLOSING_USE_MOCK !== "false";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api/v1")
  .replace(/\/+$/, "");
const SECTIONS = ["orders", "stocks", "stockDeliveries", "deliveries", "expenses"];

function validateClosingData(data) {
  if (!data?.opening || !SECTIONS.every((section) => Array.isArray(data[section]))) {
    throw new Error("Format data laporan tidak sesuai.");
  }

  return data;
}

async function request(endpoint, { method = "GET", body, signal } = {}) {
  const token = localStorage.getItem("sj_token");
  if (!token) throw new Error("Sesi login tidak tersedia.");

  const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method, headers, signal, body: body && JSON.stringify(body),
  }).catch(() => {
    signal?.throwIfAborted();
    throw new Error("Tidak bisa terhubung ke server. Cek koneksi internet, lalu coba lagi.");
  });

  if (response.status === 401) throw new Error("Sesi login berakhir. Silakan login ulang.");

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.message || "Terjadi kesalahan pada server.");
    // Bentrok dengan perangkat lain tidak bisa diulang, isiannya harus dimuat ulang dulu.
    error.needsReload = response.status === 409;
    throw error;
  }

  return result.data;
}

function localKey(user, reportDate) {
  return ["sj_laporan_harian", user.id_user ?? "-", user.id_store ?? "-", reportDate].join(":");
}

function readLocal(user, reportDate) {
  return JSON.parse(localStorage.getItem(localKey(user, reportDate)));
}

function writeLocal(user, reportDate, changes) {
  const report = { ...readLocal(user, reportDate), ...changes };
  localStorage.setItem(localKey(user, reportDate), JSON.stringify(report));
}

// Stok akhir Closing kemarin, misalnya { lele: 48 }. Bahan yang belum dihitung tidak ikut.
function getLeftovers(stocks = []) {
  return Object.fromEntries(
    stocks.filter(({ actual }) => !isBlank(actual)).map(({ id, actual }) => [id, toNumber(actual)]),
  );
}

// draft bernilai null kalau laporan tanggal itu belum pernah disimpan.
export async function getClosingReport({ user, reportDate, signal }) {
  signal?.throwIfAborted();

  if (USE_MOCK) {
    const report = readLocal(user, reportDate);
    return {
      draft: report && validateClosingData(report.draft),
      status: report?.status,
      savedAt: report?.savedAt,
      submittedAt: report?.submittedAt,
      yesterdayStocks: getLeftovers(readLocal(user, shiftDate(reportDate, -1))?.draft.stocks),
    };
  }

  const data = await request(`/reports/closing?date=${encodeURIComponent(reportDate)}`, { signal });
  return {
    idReport: data.id_report,
    version: data.versi,
    draft: data.closing && validateClosingData(data.closing),
    status: data.status,
    revisionNote: data.catatan_revisi,
    savedAt: data.updated_at,
    submittedAt: data.submitted_at,
    yesterdayStocks: data.sisa_kemarin,
    revisions: data.perlu_revisi,
  };
}

export async function saveClosingReport({ user, reportDate, idReport, version, draft }) {
  if (USE_MOCK) {
    const savedAt = new Date().toISOString();
    writeLocal(user, reportDate, { draft, savedAt });
    return { savedAt };
  }

  const data = idReport
    ? await request(`/reports/${encodeURIComponent(idReport)}/closing`, {
      method: "PATCH",
      body: { closing: draft, versi: version },
    })
    : await request("/reports/opening", {
      method: "POST",
      body: { tanggal: reportDate, closing: draft },
    });

  return { idReport: data.id_report, version: data.versi, savedAt: data.updated_at };
}

// Kelengkapan dan total dihitung ulang di backend, jadi isi laporannya tidak dikirim lagi.
export async function submitClosingReport({ user, reportDate, idReport, version }) {
  if (USE_MOCK) {
    const submittedAt = new Date().toISOString();
    writeLocal(user, reportDate, { status: "submitted", submittedAt });
    return { submittedAt };
  }

  const data = await request(`/reports/${encodeURIComponent(idReport)}/submit`, {
    method: "POST",
    body: { versi: version },
  });
  return { submittedAt: data.submitted_at };
}
