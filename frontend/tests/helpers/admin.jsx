import { act, render } from "@testing-library/react";
import { RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import router from "../../src/routes/Router";
import { loginAs } from "./session";

const GAGAL = Symbol("gagal");
export const gagal = (status, message) => ({ [GAGAL]: true, status, message });

export const INBOX_KOSONG = { connected: false, missing: [], conversations: [] };

// Tiruan API Admin. jawab({ method, path, query, isi }) mengembalikan isi data, atau gagal(status, pesan).
// Semua permintaan dicatat supaya tes bisa memeriksa apa yang dikirim ke server.
export function pasangApi(jawab) {
  const catatan = [];
  vi.stubGlobal("fetch", async (url, { method = "GET", body } = {}) => {
    const alamat = new URL(url, "http://tes");
    const permintaan = {
      method,
      path: alamat.pathname.replace(/^\/api\/v1/, ""),
      query: Object.fromEntries(alamat.searchParams),
      // foto dikirim mentah (Blob), selain itu JSON
      isi: typeof body === "string" ? JSON.parse(body) : body,
    };
    catatan.push(permintaan);

    // Disalin seperti lewat jaringan, jadi data di halaman tidak ikut berubah saat server tiruan diubah.
    const jawaban = await jawab(permintaan);
    let hasil = jawaban?.[GAGAL] ? jawaban : structuredClone(jawaban);
    if (hasil === undefined && permintaan.path === "/admin/whatsapp") hasil = INBOX_KOSONG;
    if (hasil === undefined && permintaan.path.startsWith("/admin/recap/excel")) hasil = "file excel";
    if (hasil === undefined) hasil = gagal(404, "Tidak ditemukan.");
    if (hasil === null) hasil = {};
    const status = hasil[GAGAL] ? hasil.status : 200;

    return {
      ok: status < 400,
      status,
      json: async () => (hasil[GAGAL] ? { status: "fail", message: hasil.message } : { status: "success", data: hasil }),
      blob: async () => new Blob(["isi excel"]),
    };
  });
  return catatan;
}

export async function bukaAdmin(path) {
  loginAs("admin_pusat", { nama_lengkap: "Dewi Lestari" });
  await act(() => router.navigate(path));
  render(<RouterProvider router={router} />);
}

export const permintaan = (catatan, method, path) => catatan.filter((item) => item.method === method && item.path === path);
