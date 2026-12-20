import { shrinkImage } from "../utils/imageUpload";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api/v1").replace(/\/+$/, "");

const toQuery = (params = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== ""));
  return query.size ? `?${query}` : "";
};

// Semua permintaan halaman Admin lewat sini, jadi pesan gagalnya seragam.
// file: foto (Blob) yang dikirim mentah, bukan JSON.
async function send(path, { method = "GET", body, file, signal, params } = {}) {
  const token = localStorage.getItem("sj_token");
  if (!token) throw new Error("Sesi login tidak tersedia. Silakan masuk kembali.");

  const headers = { Authorization: `Bearer ${token}` };
  if (body) headers["Content-Type"] = "application/json";
  if (file) headers["Content-Type"] = file.type;

  const response = await fetch(`${API_BASE_URL}${path}${toQuery(params)}`, {
    method, headers, signal, body: file ?? (body && JSON.stringify(body)),
  }).catch(() => {
    signal?.throwIfAborted();
    throw new Error("Tidak bisa terhubung ke server. Cek koneksi internet, lalu coba lagi.");
  });

  if (response.status === 401) throw new Error("Sesi login berakhir. Silakan masuk kembali.");
  if (response.status === 403) throw new Error("Akun ini tidak punya akses ke halaman Admin.");
  return response;
}

export async function adminRequest(path, options) {
  const response = await send(path, options);
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message || "Server sedang bermasalah. Coba lagi sebentar lagi.");
  return result?.data;
}

export const getDashboard = ({ signal, date }) => adminRequest("/admin/dashboard", { signal, params: { date } });
export const getRecap = ({ signal, ...params }) => adminRequest("/admin/recap", { signal, params });
export const getForecast = ({ signal, branchId }) => adminRequest("/admin/forecast", { signal, params: { branchId } });
// Perkiraan per menu dan ringkasan AI. Layanan AI-nya dipanggil backend, bukan browser.
export const getModelForecast = ({ signal, branchId }) => adminRequest("/admin/forecast/model", { signal, params: { branchId } });

export const getBranches = ({ signal } = {}) => adminRequest("/admin/branches", { signal });
export const createBranch = (body) => adminRequest("/admin/branches", { method: "POST", body });
export const updateBranch = (id, body) => adminRequest(`/admin/branches/${encodeURIComponent(id)}`, { method: "PATCH", body });
// Cabang yang sudah punya laporan hanya disembunyikan server: { hidden: true }.
export const deleteBranch = (id) => adminRequest(`/admin/branches/${encodeURIComponent(id)}`, { method: "DELETE" });

export const getPics = ({ signal } = {}) => adminRequest("/admin/pics", { signal });
export const createPic = (body) => adminRequest("/admin/pics", { method: "POST", body });
export const updatePic = (id, body) => adminRequest(`/admin/pics/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const deletePic = (id) => adminRequest(`/admin/pics/${encodeURIComponent(id)}`, { method: "DELETE" });
export const resetPicPassword = (id, password) => adminRequest(`/admin/pics/${encodeURIComponent(id)}/password`, {
  method: "POST", body: { password },
});

const menuPath = (id, store) => `/admin/menu/${encodeURIComponent(id)}${store ? `/stores/${encodeURIComponent(store)}` : ""}`;
export const getAdminMenu = ({ signal, store }) => adminRequest("/admin/menu", { signal, params: { store } });
export const createMenu = (body) => adminRequest("/admin/menu", { method: "POST", body });
export const updateMenu = (id, body) => adminRequest(menuPath(id), { method: "PATCH", body });
export const deleteMenu = (id) => adminRequest(menuPath(id), { method: "DELETE" });
export const setMenuPrice = (id, store, body) => adminRequest(menuPath(id, store), { method: "PUT", body });
export const removeMenuFromStore = (id, store) => adminRequest(menuPath(id, store), { method: "DELETE" });
export const copyMenu = (from, to) => adminRequest("/admin/menu/copy", { method: "POST", body: { from, to } });
const uploadImage = (file) => adminRequest("/admin/images", { method: "POST", file });

// Foto dikecilkan dulu di browser, baru diunggah. Hasilnya ID foto untuk disimpan di menu atau cabang.
export async function uploadPhoto(file) {
  const { id_image: idImage } = await uploadImage(await shrinkImage(file));
  return idImage;
}

export const getInbox = ({ signal } = {}) => adminRequest("/admin/whatsapp", { signal });
export const getMessages = ({ signal, id }) => adminRequest(`/admin/whatsapp/${encodeURIComponent(id)}/messages`, { signal });
export const sendMessage = (id, isi) => adminRequest(`/admin/whatsapp/${encodeURIComponent(id)}/messages`, {
  method: "POST", body: { isi },
});
export const markConversationRead = (id) => adminRequest(`/admin/whatsapp/${encodeURIComponent(id)}/read`, { method: "POST" });
export const updateConversation = (id, body) => adminRequest(`/admin/whatsapp/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const simulateIncoming = (body) => adminRequest("/admin/whatsapp/simulation", { method: "POST", body });

// File Excel diunduh lewat fetch karena butuh token login.
async function downloadExcel(path, params, fileName) {
  const response = await send(path, { params });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.message || "Excel gagal dibuat. Coba lagi.");
  }

  const url = URL.createObjectURL(await response.blob());
  const link = Object.assign(document.createElement("a"), {
    href: url, download: `${fileName}.xlsx`,
  });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const downloadRecapExcel = (params) => (
  downloadExcel("/admin/recap/excel", params, `rekap-sambal-joelid-${params.from}-${params.to}`)
);
export const downloadMonthlyExcel = ({ month, branch }) => (
  downloadExcel("/admin/recap/excel/monthly", { month, branchId: branch.id }, `laporan-${branch.name.toLowerCase().replace(/[^a-z\d]+/g, "-")}-${month}`)
);
