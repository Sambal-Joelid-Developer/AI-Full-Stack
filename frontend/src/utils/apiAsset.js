const API_BASE_URL = import.meta.env.VITE_API_URL || "/api/v1";

// Server mengirim alamat foto seperti "/api/v1/images/<id>". Di Vercel frontend & backend beda domain,
// jadi alamatnya ditempel ke domain API. Saat pengembangan (API lewat proxy Vite) dibiarkan apa adanya.
export function apiAssetUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return /^https?:\/\//.test(API_BASE_URL) ? new URL(path, API_BASE_URL).href : path;
}
