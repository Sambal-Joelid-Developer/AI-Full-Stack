export const MOCK_REPORT_FILTERS = {
  from: "2026-11-16",
  to: "2026-11-19",
};

const branches = [
  { id: "1", name: "Cervino" },
  { id: "2", name: "[Cabang 2]" },
  { id: "3", name: "[Cabang 3]" },
  { id: "4", name: "[Cabang 4]" },
  { id: "5", name: "[Cabang 5]" },
  { id: "6", name: "[Cabang 6]" },
];

// Urutan cabang dan angka mengikuti contoh pada frame Daftar Laporan.
const days = [
  ["2026-11-19", [
    [72, 3195000, 97000, "21:55"],
    [64, 2870000, 210000, "21:30"],
    [null, null, null, null, "in_progress"],
    [81, 3640000, 145000, "22:02"],
    [58, 2515000, 330000, "21:12", "needs_revision"],
    [null, null, null, null, "not_started"],
  ]],
  ["2026-11-18", [
    [68, 2990000, 120000, "21:47"],
    [61, 2705000, 95000, "21:40"],
    [49, 2180000, 160000, "22:15"],
    [77, 3410000, 180000, "21:58"],
    [55, 2420000, 185000, "21:38"],
    [44, 1930000, 92000, "21:49"],
  ]],
  ["2026-11-17", [
    [65, 2915000, 100000, "21:45"],
    [60, 2680000, 115000, "21:33"],
    [46, 2050000, 220000, "21:50", "needs_revision"],
    [74, 3295000, 175000, "22:01"],
    [null, null, null, null, "in_progress"],
    [41, 1890000, 146000, "21:35"],
  ]],
  ["2026-11-16", [
    [62, 2835000, 125000, "21:40"],
    [57, 2555000, 150000, "21:36"],
    [48, 2140000, 123000, "21:54"],
    [70, 3140000, 161000, "21:55"],
    [52, 2320000, 132000, "21:48"],
    [null, null, null, null, "not_started"],
  ]],
];

const reports = days.flatMap(([date, rows]) => rows.map((row, index) => {
  const branch = branches[index];
  const [orderCount, revenue, expenses, time, status = "submitted"] = row;

  return {
    id: `${date}-${branch.id}`,
    date,
    branchId: branch.id,
    branchName: branch.name,
    picName: "[nama PIC]",
    status,
    orderCount,
    revenue,
    expenses,
    submittedAt: time ? `${date}T${time}:00+07:00` : null,
  };
}));

export const mockAdminReports = { branches, reports };
