import { vi } from "vitest";
import { shiftDate } from "../../src/utils/reportDate";

export const JAM_SIMPAN = "2026-12-15T03:20:00.000Z";

const sisaStok = (laporan) => Object.fromEntries(
  (laporan?.closing.stocks ?? []).filter(({ actual }) => actual !== "").map(({ id, actual }) => [id, Number(actual)]),
);

export const tunggu = (ms) => new Promise((selesai) => { setTimeout(selesai, ms); });

// Tiruan kecil API laporan. Aturan aslinya dites di backend/tests/reports.test.js.
// menu: daftar menu cabang. Permintaan menu bisa ditahan lewat jeda.menu.
export function pasangServer(laporan = {}, { menu = [] } = {}) {
  const server = { laporan, menu, perlu_revisi: [], catatan: [], jawaban: null, jeda: {} };
  const balas = (status, data, message) => ({ ok: status < 400, status, json: async () => ({ data, message }) });

  vi.stubGlobal("fetch", async (url, { method, body, signal }) => {
    const isi = body && JSON.parse(body);
    const alamat = new URL(url, "http://tes");
    if (alamat.pathname.endsWith("/menu")) {
      await tunggu(server.jeda.menu ?? 5);
      signal?.throwIfAborted();
      return balas(200, server.menu);
    }
    const tanggal = alamat.searchParams.get("date");
    if (method !== "GET") server.catatan.push({ method, path: url.replace("/api/v1", ""), ...isi });
    await tunggu(server.jeda[tanggal] ?? 5);
    signal?.throwIfAborted();

    if (server.jawaban) return server.jawaban(balas);
    if (method === "GET") {
      const ada = server.laporan[tanggal];
      return balas(200, {
        id_report: null, status: "not_started", versi: null, closing: null, ...ada,
        sisa_kemarin: sisaStok(server.laporan[shiftDate(tanggal, -1)]), perlu_revisi: server.perlu_revisi,
      });
    }
    if (url.endsWith("/opening")) {
      if (server.laporan[isi.tanggal]) return balas(409, null, "Sudah dibuat dari perangkat lain.");
      server.laporan[isi.tanggal] = {
        id_report: `id-${isi.tanggal}`, versi: 1, status: "in_progress", closing: isi.closing, updated_at: JAM_SIMPAN,
      };
      return balas(201, server.laporan[isi.tanggal]);
    }

    const tersimpan = Object.values(server.laporan).find(({ id_report }) => url.includes(id_report));
    if (tersimpan.versi !== isi.versi) return balas(409, null, "Baru diubah dari perangkat lain.");
    Object.assign(tersimpan, { versi: tersimpan.versi + 1, updated_at: JAM_SIMPAN }, isi.closing
      ? { closing: isi.closing }
      : { status: "submitted", submitted_at: "2026-12-15T14:05:00.000Z" });
    return balas(200, tersimpan);
  });

  return server;
}
