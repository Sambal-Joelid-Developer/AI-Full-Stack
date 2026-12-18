import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import SpandukBand from "../src/features/landing_page/components/SpandukBand";

const MENU = [
  { id: 1, name: "Nasi Putih", category: "Nasi", price: 5000 },
  { id: 2, name: "Lele", category: "Lauk", price: 15000 },
  { id: 3, name: "Ayam", category: "Lauk", price: 20000 },
  { id: 4, name: "Mie Goreng Joelid", category: "Mie", price: 17500 },
];

test("pita kuning memuat lauk dan mie beserta harganya dari menu", () => {
  const { container } = render(<SpandukBand menuItems={MENU} />);
  const pita = container.querySelector(".spanduk-strip--menu").textContent;
  expect(pita).toMatch(/Lele\s*Rp\s?15\.000/);
  expect(pita).toMatch(/Mie Goreng Joelid\s*Rp\s?17\.500/);
  expect(pita).not.toContain("Nasi Putih");
});

test("pita merah memuat slogan dari mural cabang", () => {
  const { container } = render(<SpandukBand menuItems={MENU} />);
  expect(container.querySelector(".spanduk-strip--slogan").textContent).toContain("Pedesnya kelewatan dan bikin nagih!");
});

test("spanduk hanya hiasan, jadi disembunyikan dari pembaca layar", () => {
  const { container } = render(<SpandukBand menuItems={[]} />);
  expect(container.firstElementChild.getAttribute("aria-hidden")).toBe("true");
});
