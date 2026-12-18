import { afterEach, expect, test, vi } from "vitest";
import { runViewTransition } from "../src/utils/viewTransition";

afterEach(() => {
  delete document.startViewTransition;
  window.matchMedia = (query) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} });
});

test("browser tanpa View Transitions langsung menjalankan perubahan", () => {
  const update = vi.fn();
  runViewTransition(update);
  expect(update).toHaveBeenCalledTimes(1);
});

test("browser yang mendukung membungkus perubahan dalam transisi", () => {
  const update = vi.fn();
  document.startViewTransition = vi.fn((callback) => callback());
  runViewTransition(update);
  expect(document.startViewTransition).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledTimes(1);
});

test("pengguna yang minta gerak dikurangi tidak diberi transisi", () => {
  const update = vi.fn();
  document.startViewTransition = vi.fn((callback) => callback());
  window.matchMedia = (query) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} });
  runViewTransition(update);
  expect(document.startViewTransition).not.toHaveBeenCalled();
  expect(update).toHaveBeenCalledTimes(1);
});
