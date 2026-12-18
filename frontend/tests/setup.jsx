import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Maskot 3D butuh WebGL, jadi diganti kosong selama tes.
vi.mock("../src/components/mascot/AuthMascot", () => ({ default: () => null }));
vi.mock("../src/components/mascot/SidebarMascot", () => ({ default: () => null }));

// jsdom tidak punya layar, jadi gulir halaman cukup dicatat.
window.scrollTo = vi.fn();

// jsdom belum punya matchMedia. Anggap layar biasa yang tidak minta animasi dikurangi.
window.matchMedia = (query) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} });

// jsdom belum bisa membuka <dialog>, jadi buka dan tutupnya ditirukan.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};

afterEach(() => {
  cleanup();
  window.scrollTo.mockClear();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});
