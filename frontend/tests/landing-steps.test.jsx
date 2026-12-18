import { act, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import StepsSection from "../src/features/landing_page/components/StepsSection";

const daftarLangkah = () => screen.getByRole("list", { name: "Langkah ke cabang Sambal Joelid" });

test("tiga langkah tampil berurutan dan menunjuk ke bagian yang dimaksud", () => {
  render(<StepsSection />);
  const langkah = within(daftarLangkah()).getAllByRole("listitem");
  expect(langkah.map((item) => item.querySelector("h3").textContent)).toEqual([
    "Pilih menunya",
    "Cari cabang terdekat",
    "Makan di tempat atau bawa pulang",
  ]);
  expect(within(langkah[0]).getByRole("link").getAttribute("href")).toBe("#menu");
  expect(within(langkah[1]).getByRole("link").getAttribute("href")).toBe("#cabang");
});

test("garis langkah baru terisi saat section masuk layar", () => {
  let lapor;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback) { lapor = callback; }
    observe() {}
    disconnect() {}
  });
  render(<StepsSection />);
  expect(daftarLangkah().classList.contains("is-shown")).toBe(false);

  act(() => lapor([{ isIntersecting: true }]));
  expect(daftarLangkah().classList.contains("is-shown")).toBe(true);
});
