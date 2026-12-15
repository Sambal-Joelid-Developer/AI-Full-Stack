import { act, render } from "@testing-library/react";
import { RouterProvider } from "react-router-dom";
import { describe, expect, test } from "vitest";
import router from "../src/routes/Router";
import { loginAs } from "./helpers/session";

const collectPaths = (routes, parent = "") => routes.flatMap(({ path = "", index, children = [] }) => {
  const full = path.startsWith("/") ? path : `${parent}/${path}`.replace(/\/+$/, "");
  return [...(index || !children.length ? [full || "/"] : []), ...collectPaths(children, full)];
});

// Diambil dari router asli, jadi halaman baru di /pic atau /admin otomatis ikut diperiksa.
const allPaths = [...new Set(collectPaths(router.routes))];
const picPaths = allPaths.filter((path) => /^\/pic(\/|$)/.test(path));
const adminPaths = allPaths.filter((path) => /^\/admin(\/|$)/.test(path));

async function open(path) {
  render(<RouterProvider router={router} />);
  await act(() => router.navigate(path));
  return router.state.location.pathname;
}

describe("halaman PIC dan Admin", () => {
  test("ada di router", () => {
    expect(picPaths).toEqual(expect.arrayContaining(["/pic/dashboard", "/pic/kiriman", "/pic/closing", "/pic/report"]));
    expect(adminPaths).toEqual(expect.arrayContaining(["/admin/dashboard", "/admin/reports", "/admin/forecast"]));
  });

  test.each([...picPaths, ...adminPaths])("%s tidak bisa dibuka tanpa login", async (path) => {
    expect(await open(path)).toBe("/login");
  });

  test.each(picPaths)("%s tidak bisa dibuka admin", async (path) => {
    loginAs("admin_pusat");
    expect(await open(path)).toBe("/login");
  });

  test.each(adminPaths)("%s tidak bisa dibuka PIC", async (path) => {
    loginAs("pic_cabang", { id_store: "cabang-tebet" });
    expect(await open(path)).toBe("/login");
  });

  test("token yang sudah kedaluwarsa dianggap belum login", async () => {
    loginAs("pic_cabang", { id_store: "cabang-tebet", expiresIn: -60 });
    expect(await open("/pic/dashboard")).toBe("/login");
    expect(localStorage.getItem("sj_token")).toBeNull();
  });

  test("PIC yang sudah login bisa membuka halamannya", async () => {
    loginAs("pic_cabang", { id_store: "cabang-tebet" });
    expect(await open("/pic/closing")).toBe("/pic/closing");
  });
});
