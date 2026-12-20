import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { bukaAdmin, pasangApi, permintaan } from "./helpers/admin";

const ID_RINA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ID_BUDI = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

let server;
let catatan;

const percakapan = (id) => {
  const data = server.percakapan.find((item) => item.id === id);
  const terakhir = server.pesan[id].at(-1);
  return {
    ...data,
    needsReply: !data.done && terakhir.direction === "masuk",
    lastMessage: { direction: terakhir.direction, status: terakhir.status, type: "text", text: terakhir.text, fromAi: terakhir.fromAi ?? false, at: terakhir.createdAt },
  };
};

beforeEach(() => {
  server = {
    connected: false,
    problem: null,
    bot: false,
    panelUrl: null,
    percakapan: [
      { id: ID_RINA, phone: "6281311112222", name: "Rina", simulated: true, unread: 2, done: false, note: null, canReply: true, replyUntil: null },
      { id: ID_BUDI, phone: "6281333334444", name: "Budi", simulated: true, unread: 0, done: false, note: null, canReply: false, replyUntil: "2026-12-14T09:00:00.000Z" },
    ],
    pesan: {
      [ID_RINA]: [
        { id: "1", direction: "masuk", type: "text", text: "Halo, cabang Rusun buka jam berapa?", status: "simulated", failReason: null, adminName: null, createdAt: "2026-12-15T09:00:00.000Z" },
        { id: "2", direction: "masuk", type: "text", text: "Bisa pesan antar?", status: "simulated", failReason: null, adminName: null, createdAt: "2026-12-15T09:01:00.000Z" },
      ],
      [ID_BUDI]: [
        { id: "3", direction: "keluar", type: "text", text: "Sama-sama, Kak.", status: "read", failReason: null, adminName: "Dewi Lestari", createdAt: "2026-12-13T09:00:00.000Z" },
      ],
    },
  };
  catatan = pasangApi(({ method, path, isi }) => {
    if (path === "/admin/whatsapp") {
      return { connected: server.connected, missing: [], problem: server.problem, bot: server.bot, panelUrl: server.panelUrl, conversations: server.percakapan.map(({ id }) => percakapan(id)) };
    }
    if (path === "/admin/whatsapp/simulation") {
      const id = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
      server.percakapan.unshift({ id, phone: isi.no_whatsapp.replace(/^0/, "62"), name: isi.nama, simulated: true, unread: 1, done: false, note: null, canReply: true, replyUntil: null });
      server.pesan[id] = [{ id: "9", direction: "masuk", type: "text", text: isi.isi, status: "simulated", failReason: null, adminName: null, createdAt: "2026-12-15T10:00:00.000Z" }];
      return percakapan(id);
    }
    const [, , , id, aksi] = path.split("/");
    const data = server.percakapan.find((item) => item.id === id);
    if (!data) return undefined;
    if (aksi === "read") {
      data.unread = 0;
      return null;
    }
    if (aksi === "messages" && method === "POST") {
      const baru = { id: String(server.pesan[id].length + 10), direction: "keluar", type: "text", text: isi.isi, status: "simulated", failReason: null, adminName: "Dewi Lestari", createdAt: "2026-12-15T09:05:00.000Z" };
      server.pesan[id].push(baru);
      return baru;
    }
    if (aksi === "messages") return server.pesan[id];
    if (method === "PATCH") {
      Object.assign(data, isi.selesai === undefined ? {} : { done: isi.selesai }, isi.catatan === undefined ? {} : { note: isi.catatan }, isi.mode === undefined ? {} : { mode: isi.mode });
      return percakapan(id);
    }
    return undefined;
  });
});

afterEach(() => {
  vi.useRealTimers();
});

const daftar = () => screen.getByRole("list", { name: "Daftar percakapan" });

async function bukaChat(nama) {
  await bukaAdmin("/admin/whatsapp");
  fireEvent.click(await within(await screen.findByRole("list", { name: "Daftar percakapan" })).findByRole("button", { name: new RegExp(nama) }));
  return screen.findByRole("log", { name: `Percakapan dengan ${nama}` });
}

test("daftar percakapan menandai yang perlu dibalas", async () => {
  await bukaAdmin("/admin/whatsapp");
  const rina = await within(await screen.findByRole("list", { name: "Daftar percakapan" })).findByRole("button", { name: /Rina/ });
  expect(within(rina).getByText("Bisa pesan antar?")).toBeTruthy();
  expect(within(rina).getByText("2")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Perlu dibalas/ }));
  expect(within(daftar()).queryByRole("button", { name: /Budi/ })).toBeNull();
});

test("membuka percakapan menampilkan pesannya dan menandai sudah dibaca", async () => {
  const log = await bukaChat("Rina");
  expect(await within(log).findByText("Halo, cabang Rusun buka jam berapa?")).toBeTruthy();
  await waitFor(() => expect(permintaan(catatan, "POST", `/admin/whatsapp/${ID_RINA}/read`)).toHaveLength(1));
});

test("admin bisa membalas dan balasannya langsung tampil", async () => {
  const log = await bukaChat("Rina");
  await within(log).findByText("Bisa pesan antar?");
  fireEvent.click(screen.getByRole("button", { name: /terima kasih sudah menghubungi/i }));
  const kotak = screen.getByLabelText("Tulis balasan");
  expect(kotak.value).toMatch(/terima kasih sudah menghubungi/i);
  fireEvent.change(kotak, { target: { value: "Bisa, Kak. Lewat GoFood ya." } });
  fireEvent.click(screen.getByRole("button", { name: "Kirim" }));

  expect(await within(log).findByText("Bisa, Kak. Lewat GoFood ya.")).toBeTruthy();
  expect(permintaan(catatan, "POST", `/admin/whatsapp/${ID_RINA}/messages`)[0].isi).toEqual({ isi: "Bisa, Kak. Lewat GoFood ya." });
  expect(kotak.value).toBe("");
});

test("lewat 24 jam kotak balas dikunci dan alasannya dijelaskan", async () => {
  const log = await bukaChat("Budi");
  expect(await within(log).findByText("Sama-sama, Kak.")).toBeTruthy();
  expect(within(log).getByText(/Dewi Lestari/)).toBeTruthy();
  expect(screen.getByLabelText("Tulis balasan").disabled).toBe(true);
  expect(screen.getByText(/lewat 24 jam/)).toBeTruthy();
});

test("pesan baru muncul sendiri tanpa muat ulang", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const log = await bukaChat("Rina");
  await within(log).findByText("Bisa pesan antar?");

  server.pesan[ID_RINA].push({
    id: "5", direction: "masuk", type: "text", text: "Saya tunggu ya", status: "simulated", failReason: null, adminName: null, createdAt: "2026-12-15T09:06:00.000Z",
  });
  await act(() => vi.advanceTimersByTimeAsync(3500));
  expect(await within(log).findByText("Saya tunggu ya")).toBeTruthy();
});

test("percakapan bisa ditandai selesai", async () => {
  await bukaChat("Rina");
  fireEvent.click(await screen.findByRole("button", { name: "Tandai selesai" }));
  await waitFor(() => expect(permintaan(catatan, "PATCH", `/admin/whatsapp/${ID_RINA}`)[0].isi).toEqual({ selesai: true }));
  expect(await screen.findByRole("button", { name: "Buka lagi" })).toBeTruthy();
});

test("tanpa nomor WhatsApp, pesan masuk bisa disimulasikan", async () => {
  await bukaAdmin("/admin/whatsapp");
  expect(await screen.findByText(/belum tersambung/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Simulasikan pesan masuk" }));
  const form = await screen.findByRole("dialog");
  fireEvent.change(within(form).getByLabelText(/Nama pelanggan/), { target: { value: "Tono" } });
  fireEvent.change(within(form).getByLabelText(/Nomor WhatsApp/), { target: { value: "081377778888" } });
  fireEvent.change(within(form).getByLabelText(/Isi pesan/), { target: { value: "Sambalnya pedas?" } });
  fireEvent.click(within(form).getByRole("button", { name: "Kirim pesan" }));

  expect(await screen.findByRole("log", { name: "Percakapan dengan Tono" })).toBeTruthy();
  expect(permintaan(catatan, "POST", "/admin/whatsapp/simulation")[0].isi).toEqual({
    nama: "Tono", no_whatsapp: "081377778888", isi: "Sambalnya pedas?",
  });
});

test("masalah sambungan WhatsApp diberitahukan, bukan ditulis tersambung", async () => {
  server.connected = true;
  server.problem = "Nomor WhatsApp belum tersambung. Scan QR-nya dulu di WAHA.";
  await bukaAdmin("/admin/whatsapp");
  expect(await screen.findByText(/Scan QR-nya dulu di WAHA/)).toBeTruthy();
  expect(screen.getByText("Terputus")).toBeTruthy();
  expect(screen.queryByText("Tersambung")).toBeNull();
  expect(screen.queryByRole("button", { name: "Simulasikan pesan masuk" })).toBeNull();
});

test("chat tanpa batas 24 jam dan nomor yang disamarkan WhatsApp tetap bisa dibalas", async () => {
  server.connected = true;
  server.percakapan = [
    { id: ID_RINA, phone: "111122223333444@lid", name: null, simulated: false, unread: 0, done: false, note: null, canReply: true, replyUntil: null },
  ];
  await bukaAdmin(`/admin/whatsapp?chat=${ID_RINA}`);
  const info = await screen.findByRole("complementary", { name: "Info pelanggan" });
  expect(within(info).getByText("Tanpa batas")).toBeTruthy();
  expect(within(info).getAllByText("Nomor disamarkan").length).toBeGreaterThan(0);
  expect(within(info).queryByRole("link", { name: "Buka di WhatsApp" })).toBeNull();
  expect(screen.getByLabelText("Tulis balasan").disabled).toBe(false);
});

test("mode percakapan terlihat di daftar dan bisa diganti admin", async () => {
  server.bot = true;
  Object.assign(server.percakapan[0], { mode: "menunggu" });
  Object.assign(server.percakapan[1], { mode: "ai", canReply: true });
  server.percakapan[0].unread = 0;
  await bukaAdmin(`/admin/whatsapp?chat=${ID_BUDI}`);
  const info = await screen.findByRole("complementary", { name: "Info pelanggan" });
  expect(within(daftar()).getByText("Menunggu admin")).toBeTruthy();
  expect(within(daftar()).getByText("AI aktif")).toBeTruthy();

  const pilihan = within(info).getByLabelText("Mode percakapan");
  expect(pilihan.value).toBe("ai");
  expect(within(pilihan).getAllByRole("option").map(({ textContent }) => textContent)).toEqual(["AI aktif", "Menunggu admin", "Admin aktif"]);
  fireEvent.change(pilihan, { target: { value: "admin" } });
  await waitFor(() => expect(permintaan(catatan, "PATCH", `/admin/whatsapp/${ID_BUDI}`).at(-1).isi).toEqual({ mode: "admin" }));
  await waitFor(() => expect(within(info).getByLabelText("Mode percakapan").value).toBe("admin"));
});

test("balasan AI dibedakan dari balasan admin", async () => {
  server.bot = true;
  server.percakapan[1].mode = "ai";
  server.pesan[ID_BUDI].push({ id: "4", direction: "keluar", type: "text", text: "Ada, Kak.", status: "sent", failReason: null, adminName: null, fromAi: true, createdAt: "2026-12-13T09:05:00.000Z" });
  await bukaAdmin(`/admin/whatsapp?chat=${ID_BUDI}`);
  const isi = await screen.findByRole("log");
  expect(within(isi).getByText("AI Sambal Joelid")).toBeTruthy();
  expect(within(isi).getByText("Dewi Lestari")).toBeTruthy();
  expect(within(daftar()).getByText("AI: Ada, Kak.")).toBeTruthy();
});

test("tanpa chatbot, pilihan mode tidak ditampilkan", async () => {
  await bukaAdmin(`/admin/whatsapp?chat=${ID_RINA}`);
  const info = await screen.findByRole("complementary", { name: "Info pelanggan" });
  expect(within(info).queryByLabelText("Mode percakapan")).toBeNull();
  expect(within(daftar()).queryByText("AI aktif")).toBeNull();
});

test("panel WhatsApp luar tampil menggantikan inbox selama alamatnya diisi", async () => {
  Object.assign(server, { connected: true, panelUrl: "https://panel.tes", percakapan: [] });
  await bukaAdmin("/admin/whatsapp");
  const panel = await screen.findByTitle("Panel WhatsApp pelanggan");
  expect(panel.tagName).toBe("IFRAME");
  expect(panel.getAttribute("src")).toBe("https://panel.tes");
  // Panel milik server lain, jadi tidak boleh memindahkan halaman admin ke alamat lain.
  expect(panel.getAttribute("sandbox")).not.toMatch(/allow-top-navigation/);
  expect(screen.queryByRole("button", { name: "Simulasikan pesan masuk" })).toBeNull();
  expect(screen.queryByText("Pilih percakapan")).toBeNull();
});
