import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import LandingHero from "../src/features/landing_page/components/LandingHero";
import { markIntroDone } from "../src/components/mascot/introState";

vi.mock("../src/features/landing_page/components/HeroChili3D", () => ({ default: () => null }));

const MENU = [
  { id: 1, name: "Lele", category: "Lauk", price: 15000 },
  { id: 2, name: "Bandeng Presto", category: "Lauk", price: 18000 },
  { id: 3, name: "Nasi Putih", category: "Nasi", price: 5000 },
];

const renderHero = (props) => render(<MemoryRouter><LandingHero branchCount={4} {...props} /></MemoryRouter>);

afterEach(() => vi.useRealTimers());

test("judul hero menyebut lauk yang ada di menu", () => {
  renderHero({ menuItems: MENU });
  expect(screen.getByRole("heading", { level: 1 }).textContent)
    .toContain("Sambal khas Joelid, temannya lele dan bandeng presto.");
});

test("sebelum menu termuat judul tetap utuh", () => {
  renderHero();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Sambal khas Joelid, temannya lele.");
});

test("angka di hero diambil dari data menu dan cabang", () => {
  renderHero({ menuItems: MENU });
  const angka = within(screen.getByRole("list", { name: "Sambal Joelid dalam angka" }));
  expect(angka.getByText("Pilihan menu").parentElement.textContent).toContain("3");
  expect(angka.getByText("Cabang").parentElement.textContent).toContain("4");
  expect(angka.getByText("Lauk utama mulai").parentElement.textContent).toMatch(/Rp\s?15\.000/);
});

test("nama lauk diketik satu per satu setelah tirai pembuka selesai", () => {
  vi.useFakeTimers();
  markIntroDone();
  const { container } = renderHero({ menuItems: MENU });
  const ketikan = () => container.querySelector(".hero-typed").textContent;

  expect(ketikan()).toBe("");
  act(() => vi.advanceTimersByTime(1000));
  expect(ketikan()).toBe("lele");
  // ditahan sebentar, dihapus, lalu lauk berikutnya diketik
  act(() => vi.advanceTimersByTime(4000));
  expect(ketikan()).toBe("bandeng presto");
});

test("tombol masuk memakai bahasa yang sama dengan halaman masuk", () => {
  renderHero();
  expect(screen.getByRole("link", { name: "Masuk" }).getAttribute("href")).toBe("/login");
});

const navLinks = () => within(screen.getByRole("navigation", { name: "Navigasi utama" }));

test("urutan link navigasi sama dengan urutan section di halaman", () => {
  const { container } = renderHero();
  const labels = [...container.querySelectorAll("#landing-nav-links a")].map((link) => link.textContent);
  expect(labels).toEqual(["Beranda", "Menu", "Riwayat", "Tentang", "Cabang", "FAQ"]);
});

test("link Beranda menyala saat halaman baru dibuka", () => {
  renderHero();
  expect(navLinks().getByRole("link", { name: "Beranda" }).getAttribute("aria-current")).toBe("true");
  expect(navLinks().getByRole("link", { name: "Menu" }).getAttribute("aria-current")).toBeNull();
});

test("link pindah menyala ke section yang sedang dilihat", () => {
  const pemantau = [];
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback) { this.callback = callback; this.targets = []; pemantau.push(this); }
    observe(target) { this.targets.push(target); }
    disconnect() {}
  });
  render(
    <MemoryRouter>
      <LandingHero branchCount={4} />
      <section id="menu" />
    </MemoryRouter>,
  );
  const menu = document.getElementById("menu");
  act(() => pemantau
    .filter((observer) => observer.targets.includes(menu))
    .forEach((observer) => observer.callback([{ target: menu, isIntersecting: true }])));

  expect(navLinks().getByRole("link", { name: "Menu" }).getAttribute("aria-current")).toBe("true");
  expect(navLinks().getByRole("link", { name: "Beranda" }).getAttribute("aria-current")).toBeNull();
});
