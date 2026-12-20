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
    const error = new Error(
      result?.message || `Terjadi kesalahan pada server (${response.status}).`
    );
    // Bentrok dengan perangkat lain tidak bisa diulang, isiannya harus dimuat ulang dulu.
    error.needsReload = response.status === 409;
    throw error;
  }

  return result.data;
}

// draft bernilai null kalau laporan tanggal itu belum pernah disimpan.
export async function getClosingReport({ reportDate, signal }) {
  signal?.throwIfAborted();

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

export async function saveClosingReport({ reportDate, idReport, version, draft }) {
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
export async function submitClosingReport({ idReport, version }) {
  const data = await request(`/reports/${encodeURIComponent(idReport)}/submit`, {
    method: "POST",
    body: { versi: version },
  });
  return { submittedAt: data.submitted_at };
}

// Sesuai apiRoutes.js: router.get('/menu', listMenuItems)
const MENU_ENDPOINT = (idStore) => `/menu?store=${encodeURIComponent(idStore)}`;

function getCurrentStoreId() {
  try {
    const user = JSON.parse(localStorage.getItem("sj_user") || "null");
    return user?.id_store || null;
  } catch {
    return null;
  }
}

export async function getStoreMenuItems({ idStore = getCurrentStoreId(), signal } = {}) {
  signal?.throwIfAborted();
  if (!idStore) throw new Error("ID cabang tidak ditemukan pada sesi login.");

  const data = await request(MENU_ENDPOINT(idStore), { signal });
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.menu)) return data.menu;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}