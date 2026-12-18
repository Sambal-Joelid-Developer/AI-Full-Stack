import { expect, test } from "vitest";
import { menuPhoto } from "../src/data/menuPhotos";

test("lauk yang ada di papan menu cabang punya foto", () => {
  for (const name of ["Ayam", "Lele", "Nila", "Bandeng Presto", "Mie Goreng Joelid", "Oseng Kangkung"]) {
    expect(menuPhoto(name), name).toMatch(/\.webp/);
  }
});

test("tahu dan tempe memakai foto yang sama karena di papan difoto berdua", () => {
  expect(menuPhoto("Tahu")).toBe(menuPhoto("Tempe"));
});

test("nama dicocokkan tanpa peduli huruf besar dan spasi di ujung", () => {
  expect(menuPhoto("  lele ")).toBe(menuPhoto("Lele"));
});

test("menu yang tidak ada fotonya mengembalikan null", () => {
  expect(menuPhoto("Es Batu")).toBeNull();
  expect(menuPhoto(undefined)).toBeNull();
});
