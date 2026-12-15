import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { RouterProvider } from "react-router-dom";
import { expect, test } from "vitest";
import router from "../src/routes/Router";
import { loginAs } from "./helpers/session";

// Selama daftar laporan masih memakai data contoh, halamannya harus jujur soal itu.
test("mode contoh diberi label dan tidak menyebut antrean atau jumlah cabang karangan", async () => {
  loginAs("admin_pusat");
  await act(() => router.navigate("/admin/reports"));
  render(<RouterProvider router={router} />);

  expect(await screen.findByText("Data contoh")).toBeTruthy();
  expect(screen.queryByText(/menunggu/)).toBeNull();
  expect(screen.queryByText(/6 cabang/)).toBeNull();

  // Laporan contoh tidak ada di server, jadi tidak bisa dimintai revisi.
  fireEvent.click(screen.getAllByRole("button", { name: /^Buka laporan Cervino/ })[0]);
  const dialog = await screen.findByRole("dialog");
  expect(await within(dialog).findByText("Terkirim")).toBeTruthy();
  expect(within(dialog).queryByRole("button", { name: "Minta revisi" })).toBeNull();
});
