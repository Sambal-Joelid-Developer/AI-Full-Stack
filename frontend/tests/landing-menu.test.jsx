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
