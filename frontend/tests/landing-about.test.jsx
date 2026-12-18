import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { AboutSection } from "../src/features/landing_page/components/LandingInfo";

test("chip cabang di foto Tentang mengarah ke daftar cabang", () => {
  render(<AboutSection branchCount={4} />);
  const chip = screen.getByRole("link", { name: /4 cabang/ });
  expect(chip.getAttribute("href")).toBe("#cabang");
});

test("chip cabang belum tampil sebelum data cabang termuat", () => {
  render(<AboutSection branchCount={0} />);
  expect(screen.queryByRole("link", { name: /cabang/ })).toBeNull();
});

test("foto Tentang memuat slogan yang tertulis di mural", () => {
  render(<AboutSection branchCount={4} />);
  expect(screen.getByText("Pedesnya kelewatan dan bikin nagih!")).toBeTruthy();
});
