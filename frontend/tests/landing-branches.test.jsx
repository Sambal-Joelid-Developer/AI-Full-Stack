import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import BranchSection from "../src/features/landing_page/components/BranchSection";
import FaqSection from "../src/features/landing_page/components/FaqSection";
import LandingFooter from "../src/features/landing_page/components/LandingFooter";
import LandingHero from "../src/features/landing_page/components/LandingHero";
import { HelpSection } from "../src/features/landing_page/components/LandingInfo";
import MenuSection from "../src/features/landing_page/components/MenuSection";
import { faqs } from "../src/data/faqData";
import { visitSteps } from "../src/data/visitSteps";

vi.mock("../src/features/landing_page/components/HeroChili3D", () => ({ default: () => null }));

afterEach(() => vi.unstubAllEnvs());

const GOFOOD = "https://gofood.co.id/jakarta/restaurant/sambal-joelid-cervino-1a2b";
const CABANG = [
  {
    id_store: "cabang-cervino", nama_cabang: "Cervino", alamat: "Jl. KH Abdullah Syafei",
    maps_url: "https://maps.app.goo.gl/abc", gofood_url: GOFOOD, image_url: "/api/v1/images/foto-cervino",
  },
  { id_store: "cabang-rusun", nama_cabang: "Rusun", alamat: "Rusun Tebet", maps_url: null, gofood_url: null, image_url: null },
];

const kartu = (nama) => screen.getByRole("heading", { name: nama, level: 3 }).closest("article");

test("kartu cabang memakai foto cabang dan membuka GoFood cabang itu di tab baru", () => {
  render(<BranchSection branches={CABANG} status="ready" retry={() => {}} />);
  const cervino = kartu("Cervino");
  expect(cervino.querySelector("img").getAttribute("src")).toBe("/api/v1/images/foto-cervino");

  const pesan = within(cervino).getByRole("link", { name: /Pesan lewat GoFood/ });
  expect(pesan.getAttribute("href")).toBe(GOFOOD);
  expect(pesan.getAttribute("target")).toBe("_blank");
  expect(pesan.getAttribute("rel")).toContain("noopener");
  expect(within(cervino).getByRole("link", { name: /Google Maps/ }).getAttribute("href")).toBe("https://maps.app.goo.gl/abc");
});

test("cabang tanpa link GoFood tidak menampilkan tombol pesan, dan tidak ada tombol palsu", () => {
  render(<BranchSection branches={CABANG} status="ready" retry={() => {}} />);
  const rusun = kartu("Rusun");
  expect(within(rusun).queryByRole("link", { name: /GoFood/ })).toBeNull();
  // belum ada foto: latar hijau dengan logo
  expect(rusun.querySelector(".branch-card-photo--empty")).toBeTruthy();
  expect(rusun.querySelector('img[src^="/api/v1/images"]')).toBeNull();
  expect(screen.queryByRole("button", { name: /Pesan di sini/ })).toBeNull();
});

test("bagian Menu punya tombol GoFood untuk cabang yang sedang dipilih", () => {
  const menu = {
    activeCategory: "Semua", setActiveCategory: vi.fn(), menuCategories: ["Semua"], filteredMenu: [],
    store: "cabang-cervino", status: "ready", retry: vi.fn(),
  };
  const { rerender } = render(<MenuSection menu={menu} branches={CABANG} onPickBranch={() => {}} />);
  expect(screen.getByRole("link", { name: /Pesan lewat GoFood/ }).getAttribute("href")).toBe(GOFOOD);

  rerender(<MenuSection menu={{ ...menu, store: "cabang-rusun" }} branches={CABANG} onPickBranch={() => {}} />);
  expect(screen.queryByRole("link", { name: /GoFood/ })).toBeNull();
});

test("tidak ada lagi riwayat pesanan di navigasi maupun footer", () => {
  render(<MemoryRouter><LandingHero branchCount={2} /><LandingFooter /></MemoryRouter>);
  expect(screen.queryByRole("link", { name: /Riwayat/ })).toBeNull();
  expect(document.querySelector('a[href="#riwayat"]')).toBeNull();
});

test("FAQ dan langkah ke cabang mengarahkan pesan antar ke GoFood, bukan ke website", () => {
  const semuaJawaban = faqs.map(({ question, answer }) => `${question} ${answer}`).join(" ");
  expect(semuaJawaban).not.toMatch(/riwayat/i);
  expect(semuaJawaban).toMatch(/GoFood/);
  expect(visitSteps.at(-1).text).toMatch(/GoFood/);
});

test("tombol WhatsApp membuka chat ke nomor resmi kalau nomornya sudah diisi", () => {
  vi.stubEnv("VITE_WHATSAPP_NUMBER", "081234567890");
  render(<HelpSection />);
  const chat = screen.getByRole("link", { name: /Chat via WhatsApp/ });
  expect(chat.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
  expect(chat.getAttribute("target")).toBe("_blank");
  expect(screen.queryByText(/\d{3}-\d{4}/)).toBeNull();
});

test("tanpa nomor WhatsApp, bagian bantuan mengarahkan ke cabang, bukan tombol kosong", () => {
  vi.stubEnv("VITE_WHATSAPP_NUMBER", "");
  const { unmount } = render(<FaqSection />);
  expect(screen.queryByRole("link", { name: /WhatsApp/ })).toBeNull();
  expect(screen.getByRole("link", { name: /Lihat bantuan/ }).getAttribute("href")).toBe("#bantuan");
  unmount();

  render(<HelpSection />);
  expect(screen.queryByRole("link", { name: /WhatsApp/ })).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("link", { name: /cabang/i }).getAttribute("href")).toBe("#cabang");
});
