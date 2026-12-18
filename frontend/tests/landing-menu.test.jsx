import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import MenuSection from "../src/features/landing_page/components/MenuSection";

afterEach(() => {
  delete document.startViewTransition;
});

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
    selectedCount: 0,
    addMenuItem: vi.fn(),
    status: "ready",
    retry: vi.fn(),
    ...overrides,
  };
}

test("ganti kategori lewat transisi supaya kartu bergeser, bukan loncat", () => {
  document.startViewTransition = vi.fn((callback) => callback());
  const menu = fakeMenu();
  render(<MenuSection menu={menu} showNotice={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Lauk" }));
  expect(document.startViewTransition).toHaveBeenCalledTimes(1);
  expect(menu.setActiveCategory).toHaveBeenCalledWith("Lauk");
});

test("tanpa dukungan browser, kategori tetap langsung berganti", () => {
  const menu = fakeMenu();
  render(<MenuSection menu={menu} showNotice={() => {}} />);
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
  const { container } = render(<MenuSection menu={menu} showNotice={() => {}} />);
  const [lele, esBatu] = container.querySelectorAll(".menu-card");
  const photo = lele.querySelector(".menu-dish-icon img");
  expect(photo.getAttribute("src")).toMatch(/lele\.webp/);
  // nama menu sudah ada di judul kartu, jadi fotonya cukup hiasan
  expect(photo.getAttribute("alt")).toBe("");
  expect(esBatu.querySelector(".menu-dish-icon img")).toBeNull();
  expect(esBatu.querySelector(".menu-dish-icon").textContent).toBe("🥤");
});
