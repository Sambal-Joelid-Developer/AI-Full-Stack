import { expect, test } from "vitest";
import { scrollProgress } from "../src/three/utils";

// rect = posisi kotak cobek di layar; tinggi layar 800
const box = (top, height = 400) => ({ top, height });

test("nol selama kotak cobek masih di posisi awalnya atau di bawahnya", () => {
  expect(scrollProgress(box(200), 800)).toBe(0);
  expect(scrollProgress(box(600), 800, 200)).toBe(0);
});

test("naik sebanding jarak scroll sejak posisi awal", () => {
  expect(scrollProgress(box(0), 800, 200)).toBeCloseTo(0.25);
  expect(scrollProgress(box(-200), 800, 200)).toBeCloseTo(0.5);
});

test("mentok di satu begitu kotak sudah lewat dari layar", () => {
  expect(scrollProgress(box(-900), 800, 200)).toBe(1);
});
