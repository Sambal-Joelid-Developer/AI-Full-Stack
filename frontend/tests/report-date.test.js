import { expect, test } from "vitest";
import { formatReportDate, getOperationalDate, shiftDate } from "../src/features/pic/utils/reportDate";

test("closing lewat tengah malam masih masuk laporan hari sebelumnya", () => {
  expect(getOperationalDate(new Date("2026-12-15T22:30:00+07:00"))).toBe("2026-12-15");
  expect(getOperationalDate(new Date("2026-12-16T00:30:00+07:00"))).toBe("2026-12-15");
  expect(getOperationalDate(new Date("2026-12-16T04:00:00+07:00"))).toBe("2026-12-16");
});

test("tanggal bisa digeser melewati pergantian bulan", () => {
  expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
  expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
});

test("tanggal ditulis dalam bahasa Indonesia", () => {
  expect(formatReportDate("2026-12-15")).toBe("Selasa, 15 Des 2026");
});
