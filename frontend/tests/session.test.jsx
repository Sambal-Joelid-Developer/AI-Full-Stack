import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, test, vi } from "vitest";
import LandingHero from "../src/features/landing_page/components/LandingHero";
import LoginPage from "../src/features/login_and_register/pages/LoginPage";
import { loginAs } from "./helpers/session";

vi.mock("../src/features/landing_page/components/HeroChili3D", () => ({ default: () => null }));

const renderHero = () => render(<MemoryRouter><LandingHero branchCount={4} /></MemoryRouter>);

test("login menyimpan nama cabang dan id akun", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({
    status: "success",
    data: {
      access_token: "token", id_user: "u-1", role: "pic_cabang", id_store: "cabang-tebet",
      nama_cabang: "PSPT", nama_lengkap: "Budi Santoso", redirect_url: "/pic/dashboard",
    },
  })));
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/pic/dashboard" element={<p>halaman PIC</p>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "budi@example.com" } });
  fireEvent.change(screen.getByLabelText("Kata sandi"), { target: { value: "rahasia123" } });
  fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

  await waitFor(() => expect(screen.getByText("halaman PIC")).toBeTruthy());
  expect(JSON.parse(localStorage.getItem("sj_user"))).toMatchObject({ id_user: "u-1", nama_cabang: "PSPT" });
});

test("landing menawarkan tombol Masuk kalau belum masuk", () => {
  renderHero();
  expect(screen.getByRole("link", { name: "Masuk" })).toBeTruthy();
});

test("pelanggan yang sudah masuk bisa keluar dari landing", () => {
  loginAs("customer");
  renderHero();
  expect(screen.queryByRole("link", { name: "Masuk" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Keluar" }));

  expect(localStorage.getItem("sj_token")).toBeNull();
  expect(screen.getByRole("link", { name: "Masuk" })).toBeTruthy();
});

test.each([["pic_cabang", "/pic/dashboard"], ["admin_pusat", "/admin/dashboard"]])(
  "%s mendapat jalan pintas ke dashboard dari landing",
  (role, path) => {
    loginAs(role);
    renderHero();
    expect(screen.getByRole("link", { name: "Dashboard" }).getAttribute("href")).toBe(path);
  },
);
