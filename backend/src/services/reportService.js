import {
  createReport, findAdminReport, findBranchReports, findReport,
  listAdminReports, openForRevision, saveReport, submitReport,
} from '../models/reportModel.js';
import { getListedStores } from '../models/storeModel.js';
import { httpError } from '../utils/httpError.js';
import { getOperationalDate, shiftDate } from '../utils/reportDate.js';
import { getLeftovers, getMissingItems, getTotals } from '../utils/reportSummary.js';

const ADMIN_LIST_DAYS = 90;

const NOT_STARTED = {
  id_report: null,
  status: 'not_started',
  versi: null,
  isi: null,
  catatan_revisi: null,
  updated_at: null,
  submitted_at: null,
};

const notFound = () => httpError(404, 'Laporan tidak ditemukan.');

export const getDailyReport = async (idStore, tanggal) => {
  const reports = await findBranchReports(idStore, tanggal);
  const findByDate = (date) => reports.find((report) => report.tanggal === date);
  const { isi, ...report } = findByDate(tanggal) ?? { ...NOT_STARTED, tanggal };

  return {
    ...report,
    closing: isi,
    sisa_kemarin: getLeftovers(findByDate(shiftDate(tanggal, -1))?.isi.stocks),
    perlu_revisi: reports
      .filter((item) => item.status === 'needs_revision' && item.tanggal !== tanggal)
      .map((item) => ({ tanggal: item.tanggal, catatan: item.catatan_revisi })),
  };
};

export const startReport = async (user, { tanggal, closing }) => {
  const report = await createReport({
    idStore: user.id_store, idUser: user.id_user, tanggal, isi: closing,
  });
  if (!report) {
    throw httpError(409, 'Laporan tanggal ini sudah dibuat dari perangkat lain. Muat ulang dulu halamannya.');
  }
  return report;
};

// Dipanggil kalau laporan tidak jadi berubah, untuk memberi tahu PIC penyebabnya.
const explainRejection = async (user, idReport) => {
  const report = await findReport(idReport, user.id_store);
  if (!report) return notFound();
  if (report.status === 'submitted') {
    return httpError(409, 'Laporan ini sudah dikirim dan terkunci.');
  }
  return httpError(409, 'Laporan ini baru diubah dari perangkat lain. Muat ulang dulu supaya isiannya yang terbaru.');
};

export const updateReport = async (user, idReport, { versi, closing }) => {
  const report = await saveReport({
    idReport, idStore: user.id_store, idUser: user.id_user, versi, isi: closing,
  });
  if (!report) throw await explainRejection(user, idReport);
  return report;
};

export const sendReport = async (user, idReport, { versi }) => {
  const report = await findReport(idReport, user.id_store);
  if (report?.versi !== versi) throw await explainRejection(user, idReport);

  const { sisa_kemarin } = await getDailyReport(user.id_store, report.tanggal);
  const missing = getMissingItems(report.isi, sisa_kemarin);
  if (missing.length) throw httpError(422, `Laporan belum lengkap. ${missing.join(' ')}`, missing);

  const submitted = await submitReport({
    idReport, idStore: user.id_store, versi, totals: getTotals(report.isi),
  });
  if (!submitted) throw await explainRejection(user, idReport);
  return submitted;
};

// Cabang yang belum membuat laporan hari ini ikut ditampilkan, supaya admin tahu siapa yang belum mulai.
export const getAdminReports = async () => {
  const today = getOperationalDate();
  const [stores, reports] = await Promise.all([
    getListedStores(),
    listAdminReports(shiftDate(today, -ADMIN_LIST_DAYS)),
  ]);
  const hasReportToday = (idStore) => (
    reports.some(({ date, branchId }) => date === today && branchId === idStore)
  );
  const notStarted = stores.filter(({ id_store }) => !hasReportToday(id_store)).map((store) => ({
    id: `${today}-${store.id_store}`,
    date: today,
    branchId: store.id_store,
    branchName: store.nama_cabang,
    picName: null,
    status: 'not_started',
    orderCount: null,
    revenue: null,
    expenses: null,
    submittedAt: null,
    revisionNote: null,
  }));

  return {
    branches: stores.map(({ id_store, nama_cabang }) => ({ id: id_store, name: nama_cabang })),
    reports: [...notStarted, ...reports],
  };
};

export const getAdminReport = async (idReport) => {
  const report = await findAdminReport(idReport);
  if (!report) throw notFound();
  return report;
};

export const requestRevision = async (idReport, { catatan }) => {
  const opened = await openForRevision(idReport, catatan);
  const report = await getAdminReport(idReport);
  if (!opened) throw httpError(409, 'Revisi cuma bisa diminta untuk laporan yang sudah terkirim.');
  return report;
};
