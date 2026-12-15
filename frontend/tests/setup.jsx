import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Maskot 3D butuh WebGL, jadi diganti kosong selama tes.
vi.mock("../src/components/mascot/AuthMascot", () => ({ default: () => null }));
vi.mock("../src/components/mascot/SidebarMascot", () => ({ default: () => null }));

// jsdom tidak punya layar, jadi gulir halaman cukup dicatat.
window.scrollTo = vi.fn();

afterEach(() => {
  cleanup();
  window.scrollTo.mockClear();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});
