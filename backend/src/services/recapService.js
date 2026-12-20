import { getStoreMenu } from '../models/menuModel.js';
import { listReportsForRecap } from '../models/reportModel.js';
import { getListedStores } from '../models/storeModel.js';
import { listActivePics } from '../models/userModel.js';
import { httpError } from '../utils/httpError.js';
import { getDatesBetween, getOperationalDate, shiftDate } from '../utils/reportDate.js';
import { getStockIssues, getTopExpense, sumReports, summarizeStocks } from '../utils/recapSummary.js';

const isSent = ({ status }) => status === 'submitted';

export const pickStores = (stores, branchId) => {
  if (!branchId) return stores;
  const store = stores.find(({ id_store }) => id_store === branchId);
  if (!store) throw httpError(404, 'Cabang tidak ditemukan.');
  return [store];
};

export const toBranches = (stores) => stores.map(({ id_store, nama_cabang }) => ({ id: id_store, name: nama_cabang }));

export const getDashboard = async ({ date = getOperationalDate() }) => {
  const weekStart = shiftDate(date, -6);
  const [stores, pics, reports] = await Promise.all([
    getListedStores(),
    listActivePics(),
    listReportsForRecap({ from: weekStart, to: date }),
  ]);
  const sent = reports.filter(isSent);
  const today = reports.filter((report) => report.date === date);
  const sentToday = today.filter(isSent);

  return {
    date,
    total: sumReports(sentToday),
    topExpense: getTopExpense(sentToday),
    stockIssues: getStockIssues(sentToday),
    week: getDatesBetween(weekStart, date).map((day) => {
      const { revenue, sentReports } = sumReports(sent.filter((report) => report.date === day));
      return { date: day, revenue, sentReports };
    }),
    branches: toBranches(stores).map((branch) => {
      const report = today.find(({ branchId }) => branchId === branch.id);
      return {
        ...branch,
        reportId: report?.id ?? null,
        status: report?.status ?? 'not_started',
        submittedAt: report?.submittedAt ?? null,
        revenue: report && isSent(report) ? sumReports([report]).revenue : null,
        pics: pics.filter(({ branchId }) => branchId === branch.id).map(({ name, phone }) => ({ name, phone })),
      };
    }),
  };
};

// Dipakai halaman Rekap dan file Excel. Laporan yang belum terkirim cuma dihitung jumlahnya.
export const getRecap = async ({ from, to, branchId }) => {
  const listed = await getListedStores();
  const stores = pickStores(listed, branchId);
  const reports = await listReportsForRecap({ from, to, branchId });
  const sent = reports.filter(isSent);
  const total = sumReports(sent);

  const today = getOperationalDate();
  const days = getDatesBetween(from, to).length;
  const expectedReports = getDatesBetween(from, to < today ? to : today).length;
  // Cabang yang sudah tidak tampil di website tetap dihitung kalau punya laporan di rentang ini.
  const known = new Set(stores.map(({ id_store }) => id_store));
  const others = new Map(sent.filter((report) => !known.has(report.branchId))
    .map((report) => [report.branchId, { id: report.branchId, name: report.branchName }]));
  const branches = [...toBranches(stores), ...others.values()];
  const ofBranch = (id) => sent.filter((report) => report.branchId === id);

  return {
    from,
    to,
    days,
    branches: toBranches(listed),
    unfinished: reports.length - sent.length,
    rows: branches.map(({ id, name }) => {
      const totals = sumReports(ofBranch(id));
      return {
        branchId: id, branchName: name, expectedReports, ...totals,
        share: total.revenue ? totals.revenue / total.revenue : 0,
      };
    }),
    total: { ...total, expectedReports: expectedReports * branches.length },
    stocks: branches.map(({ id, name }) => ({
      branchId: id, branchName: name, materials: summarizeStocks(ofBranch(id)),
    })).filter(({ materials }) => materials.length),
    daily: sent.map((report) => ({
      date: report.date, branchId: report.branchId, branchName: report.branchName, ...sumReports([report]),
    })),
  };
};

// Laporan satu cabang selama sebulan, satu baris per tanggal. Yang belum terkirim tidak punya closing.
export const getMonthlyReports = async ({ month, branchId }) => {
  const [store] = pickStores(await getListedStores(), branchId);
  const from = `${month}-01`;
  const to = shiftDate(`${shiftDate(from, 31).slice(0, 7)}-01`, -1);
  const [reports, menu] = await Promise.all([listReportsForRecap({ from, to, branchId }), getStoreMenu(branchId)]);

  return {
    month,
    branchName: store.nama_cabang,
    menu,
    days: getDatesBetween(from, to).map((date) => {
      const report = reports.find((item) => item.date === date);
      return { date, status: report?.status ?? null, closing: report?.closing ?? null };
    }),
  };
};
