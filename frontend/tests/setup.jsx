import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Maskot 3D butuh WebGL, jadi diganti kosong selama tes.
vi.mock("../src/components/mascot/AuthMascot", () => ({ default: () => null }));
vi.mock("../src/components/mascot/SidebarMascot", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});
