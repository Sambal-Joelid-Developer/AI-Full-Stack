const TOKEN_KEY = "sj_token";
const USER_KEY = "sj_user";

export const DASHBOARD_BY_ROLE = {
  admin_pusat: "/admin/dashboard",
  pic_cabang: "/pic/dashboard",
};

// Cuma untuk mengatur tampilan. Pemeriksaan token yang sebenarnya tetap di backend.
function isExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/")));
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function saveSession({ access_token, id_user, role, id_store, nama_cabang, nama_lengkap }) {
  localStorage.setItem(TOKEN_KEY, access_token);
  localStorage.setItem(USER_KEY, JSON.stringify({ id_user, role, id_store, nama_cabang, nama_lengkap }));
}

// Sesi yang rusak atau sudah kedaluwarsa dihapus sekalian, jadi halaman lain tidak perlu mengecek lagi.
export function getSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const user = readUser();

  if (!token || !user?.role || isExpired(token)) {
    clearSession();
    return null;
  }

  return { token, user };
}
