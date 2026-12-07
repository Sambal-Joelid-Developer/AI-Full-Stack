
import { createInitialClosing } from "../data/closingData";

// Konfigurasi sumber data Closing.
// Default menggunakan mock selama backend belum tersedia.
export const USE_MOCK =
  import.meta.env.VITE_CLOSING_USE_MOCK !== "false";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:9000/api/v1"
).replace(/\/+$/, "");

// Memastikan struktur data sesuai kebutuhan komponen Closing.
function validateClosingData(data) {
  const sections = [
    "orders",
    "stocks",
    "deliveries",
    "expenses",
  ];

  const isValid = sections.every(
    (section) => Array.isArray(data?.[section]),
  );

  if (!isValid) {
    throw new Error("Format data Closing tidak sesuai.");
  }

  return data;
}

// ======================================================
// API CLIENT
// Menggunakan token autentikasi project yang sudah ada.
// ======================================================

async function request(endpoint, options = {}) {
  const token = localStorage.getItem("sj_token");

  if (!token) {
    throw new Error("Sesi login tidak tersedia.");
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    },
  );

  const result = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new Error("Sesi login berakhir. Silakan login ulang.");
  }

  if (response.status === 403) {
    throw new Error("Anda tidak memiliki akses laporan ini.");
  }

  if (!response.ok) {
    throw new Error(
      result?.message || "Terjadi kesalahan pada server.",
    );
  }

  return result;
}

// ======================================================
// GET CLOSING
// Mengambil laporan berdasarkan tanggal operasional.
// ======================================================

export async function getClosingReport({
  reportDate,
  draftKey,
  signal,
}) {
  if (USE_MOCK) {
    const stored = sessionStorage.getItem(draftKey);

    return {
      idReport: null,
      draft: stored
        ? validateClosingData(JSON.parse(stored))
        : createInitialClosing(),
    };
  }

  // TODO BACKEND:
  // Endpoint berikut merupakan rancangan kontrak API.
  // Sesuaikan setelah disepakati bersama anggota tim.
  const result = await request(
    `/reports/closing?date=${encodeURIComponent(reportDate)}`,
    { signal },
  );

  if (!result?.data?.id_report) {
    throw new Error("Laporan harian belum tersedia.");
  }

  return {
    idReport: result.data.id_report,
    draft: validateClosingData(result.data.closing),
  };
}

// ======================================================
// SAVE CLOSING
// Menyimpan perubahan draft laporan.
// ======================================================

export async function saveClosingReport({
  idReport,
  draftKey,
  draft,
}) {
  validateClosingData(draft);

  if (USE_MOCK) {
    sessionStorage.setItem(
      draftKey,
      JSON.stringify(draft),
    );

    return;
  }

  if (!idReport) {
    throw new Error("ID laporan belum tersedia.");
  }

  // TODO BACKEND:
  // PATCH memperbarui laporan harian yang sudah dibuat.
  // Kepemilikan laporan wajib diperiksa oleh backend.
  return request(
    `/reports/${encodeURIComponent(idReport)}/closing`,
    {
      method: "PATCH",
      body: JSON.stringify({
        closing: draft,
      }),
    },
  );
}
