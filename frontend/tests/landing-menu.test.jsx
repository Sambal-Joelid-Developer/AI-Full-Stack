import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import MenuSection from "../src/features/landing_page/components/MenuSection";
import useMenu from "../src/hooks/useMenu";

afterEach(() => {
  delete document.startViewTransition;
  vi.unstubAllGlobals();
});

const BRANCHES = [
  { id_store: "cabang-cervino", nama_cabang: "Cervino" },
  { id_store: "cabang-rusun", nama_cabang: "Rusun" },
];

function fakeMenu(overrides = {}) {
  const items = [
    { id: "1", name: "Nasi Putih", category: "Nasi", price: 5000 },
    { id: "3", name: "Ayam", category: "Lauk", price: 20000 },
  ];
  return {
    activeCategory: "Semua",
    setActiveCategory: vi.fn(),
    menuCategories: ["Semua", "Nasi", "Lauk"],
    filteredMenu: items,
    store: "cabang-cervino",
    status: "ready",
    retry: vi.fn(),
    ...overrides,
  };
}

test("ganti kategori lewat transisi supaya kartu bergeser, bukan loncat", () => {
  document.startViewTransition = vi.fn((callback) => callback());
  const menu = fakeMenu();
  render(<MenuSection menu={menu} branches={BRANCHES} onPickBranch={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Lauk" }));
  expect(document.startViewTransition).toHaveBeenCalledTimes(1);
  expect(menu.setActiveCategory).toHaveBeenCalledWith("Lauk");
});

test("tanpa dukungan browser, kategori tetap langsung berganti", () => {
  const menu = fakeMenu();
  render(<MenuSection menu={menu} branches={BRANCHES} onPickBranch={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Nasi" }));
  expect(menu.setActiveCategory).toHaveBeenCalledWith("Nasi");
});

test("kartu menu memakai foto asli kalau ada, emoji kalau belum", () => {
  const menu = fakeMenu({
    filteredMenu: [
      { id: "5", name: "Lele", category: "Lauk", price: 15000 },
      { id: "34", name: "Es Batu", category: "Minuman", price: 2000 },
    ],
  });
  const { container } = render(<MenuSection menu={menu} branches={BRANCHES} onPickBranch={() => {}} />);
  const [lele, esBatu] = container.querySelectorAll(".menu-card");
  const photo = lele.querySelector(".menu-dish-icon img");
  expect(photo.getAttribute("src")).toMatch(/lele\.webp/);
  // nama menu sudah ada di judul kartu, jadi fotonya cukup hiasan
  expect(photo.getAttribute("alt")).toBe("");
  expect(esBatu.querySelector(".menu-dish-icon img")).toBeNull();
  expect(esBatu.querySelector(".menu-dish-icon").textContent).toBe("🥤");
});

test("pengunjung memilih cabang untuk melihat menu dan harga cabang itu", () => {
  const onPickBranch = vi.fn();
  render(<MenuSection menu={fakeMenu()} branches={BRANCHES} onPickBranch={onPickBranch} />);
  const pilih = screen.getByLabelText("Menu dan harga di cabang");
  expect(pilih.value).toBe("cabang-cervino");
  expect([...pilih.options].map((option) => option.textContent)).toEqual(["Cervino", "Rusun"]);
  fireEvent.change(pilih, { target: { value: "cabang-rusun" } });
  expect(onPickBranch).toHaveBeenCalledWith("cabang-rusun");
});

test("menu yang habis di cabang itu diberi tanda, dan tidak ada tombol tambah pesanan", () => {
  const menu = fakeMenu({
    filteredMenu: [
      { id: "5", name: "Lele", category: "Lauk", price: 15000, available: false },
      { id: "3", name: "Ayam", category: "Lauk", price: 20000, available: true },
    ],
  });
  const { container } = render(<MenuSection menu={menu} branches={BRANCHES} onPickBranch={() => {}} />);
  const [lele, ayam] = container.querySelectorAll(".menu-card");
  expect(lele.textContent).toContain("Sedang habis");
  expect(ayam.textContent).not.toContain("Sedang habis");
  expect(screen.queryByRole("button", { name: /daftar pilihan/ })).toBeNull();
});

test("foto unggahan admin dipakai lebih dulu daripada foto bawaan", () => {
  const menu = fakeMenu({ filteredMenu: [{ id: "5", name: "Lele", category: "Lauk", price: 15000, image_url: "/api/v1/images/abc" }] });
  const { container } = render(<MenuSection menu={menu} branches={BRANCHES} onPickBranch={() => {}} />);
  expect(container.querySelector(".menu-dish-icon img").getAttribute("src")).toBe("/api/v1/images/abc");
});

test("useMenu mengambil menu cabang yang dipilih dan mencatat cabangnya", async () => {
  const alamat = [];
  vi.stubGlobal("fetch", async (url) => {
    alamat.push(url);
    const store = new URL(url, "http://tes").searchParams.get("store") ?? "cabang-cervino";
    return { ok: true, json: async () => ({ status: "success", store, data: [{ id: "5", name: "Lele", category: "Lauk", price: 15000, available: true }] }) };
  });

  const { result, rerender } = renderHook(({ store }) => useMenu(store), { initialProps: { store: "" } });
  await waitFor(() => expect(result.current.store).toBe("cabang-cervino"));
  expect(alamat[0]).toBe("/api/v1/menu");

  rerender({ store: "cabang-rusun" });
  await waitFor(() => expect(result.current.store).toBe("cabang-rusun"));
  expect(alamat[1]).toBe("/api/v1/menu?store=cabang-rusun");
  expect(result.current.menuItems).toHaveLength(1);
});
