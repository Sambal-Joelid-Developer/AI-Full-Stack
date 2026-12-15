import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test, vi } from "vitest";
import RegisterPage from "../src/features/login_and_register/pages/RegisterPage";

function renderForm() {
  const fetchMock = vi.fn(async () => Response.json(
    { status: "success", message: "Pendaftaran berhasil!", data: [] },
    { status: 201 },
  ));
  vi.stubGlobal("fetch", fetchMock);
  render(<MemoryRouter><RegisterPage /></MemoryRouter>);
  return fetchMock;
}

test("form daftar tidak menawarkan akun PIC atau Admin", () => {
  renderForm();

  expect(screen.queryByText("Kamu daftar sebagai")).toBeNull();
  expect(screen.queryByRole("button", { name: /PIC Cabang|Admin Pusat/ })).toBeNull();
  expect(screen.queryByRole("combobox")).toBeNull();
});

test("data yang dikirim tidak membawa peran atau cabang", async () => {
  const fetchMock = renderForm();
  const isi = (placeholder, value) =>
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

  isi("Masukkan nama lengkap", "Sinta Lestari");
  isi("nama@email.com", "sinta@example.com");
  isi("08xxxxxxxxxx", "085712345678");
  isi("Minimal 8 karakter", "rahasia123");
  isi("Ulangi kata sandi", "rahasia123");
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Daftar" }));

  await waitFor(() => expect(screen.getByText("Pendaftaran berhasil!")).toBeTruthy());
  const [url, options] = fetchMock.mock.calls.at(-1);
  expect(url).toMatch(/\/auth\/register$/);
  expect(Object.keys(JSON.parse(options.body)).sort()).toEqual(
    ["confirm_password", "email", "nama_lengkap", "no_whatsapp", "password"],
  );
});
