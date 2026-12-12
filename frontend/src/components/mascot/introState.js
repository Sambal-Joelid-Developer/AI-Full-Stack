// Status animasi pembuka. Diputar sekali per sesi tab (sessionStorage), dilewati kalau
// pengguna memilih kurangi animasi. Komponen lain (cabai hero, maskot landing) menunggu
// pembuka selesai supaya animasinya tidak terjadi di balik tirai.

const STORAGE_KEY = "sj_intro_seen";

function shouldPlayIntro() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return sessionStorage.getItem(STORAGE_KEY) !== "1";
  } catch {
    return false;
  }
}

let introDone = !shouldPlayIntro();
const listeners = new Set();

export function isIntroDone() {
  return introDone;
}

export function markIntroDone() {
  if (introDone) return;
  introDone = true;
  try {
    sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // sessionStorage bisa diblokir browser; pembuka cukup tidak diulang selama halaman terbuka
  }
  listeners.forEach((listener) => listener());
  listeners.clear();
}

// Mengembalikan fungsi untuk berhenti mendengarkan
export function onIntroDone(listener) {
  if (introDone) {
    listener();
    return () => {};
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}
