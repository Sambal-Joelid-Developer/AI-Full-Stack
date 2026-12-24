import { createHash } from 'node:crypto';
import { listReportsForRecap } from '../models/reportModel.js';
import { getListedStores } from '../models/storeModel.js';
import { httpError } from '../utils/httpError.js';
import { averageForecast, getRecordedHistory, getReportHistory, menuName, OFTEN_OUT_DAYS, REQUIRED_DAYS } from '../utils/modelHistory.js';
import { getOperationalDate, shiftDate } from '../utils/reportDate.js';
import { getForecast } from './forecastService.js';
import { pickStores } from './recapService.js';
import { isStockModelReady, requestForecast, requestSummary } from './stockModelClient.js';
import { summarizeStock } from './stockSummaryService.js';

// Catatan harian dan model dari tim data baru ada untuk Cervino.
const SUPPORTED_BRANCH = 'Cervino';
const SERVICE_LEVEL = 0.8;
const LOOKBACK_DAYS = 120;
const TOP_MENUS = 6;

// Riwayat yang sama selalu menghasilkan prediksi yang sama, jadi hasil model terakhir disimpan.
// Kuncinya ikut dihitung, jadi ganti kunci langsung dicoba.
let saved = { key: null, result: null };

const askService = async (date, { rows, daily, outDays }) => {
  const body = {
    cabang: SUPPORTED_BRANCH, tanggal: date, target_layanan: SERVICE_LEVEL,
    hari_habis_14: outDays, riwayat_komoditas: rows, riwayat_harian: daily,
  };
  const key = createHash('sha256').update(process.env.AI_SERVICE_API_KEY).update(JSON.stringify(body)).digest('hex');
  if (saved.key === key) return saved.result;

  const { versi_model: modelVersion, fallback, hasil } = await requestForecast(body);
  const result = { modelVersion, usesModel: !fallback, rows: hasil, summary: await askServiceSummary(date, hasil) };
  if (result.usesModel && result.summary) saved = { key, result };
  return result;
};

// null kalau bukan buatan Gemini, supaya ringkasannya dibuat lewat AI_API_KEY.
const askServiceSummary = async (date, rows) => {
  try {
    const { ringkasan, rekomendasi, sumber } = await requestSummary({
      cabang: SUPPORTED_BRANCH, tanggal: date,
      hasil: rows.map((row) => ({ ...row, komoditas: menuName(row.komoditas) })),
    });
    return sumber === 'gemini' ? { text: ringkasan, recommendations: rekomendasi, source: 'gemini' } : null;
  } catch (error) {
    console.error('Ringkasan layanan tim AI gagal:', error.message);
    return null;
  }
};

const toItem = ({ komoditas, prediksi, saran_stok: suggestion, sumber }, outDays) => ({
  name: menuName(komoditas),
  prediction: Math.round(prediksi * 10) / 10,
  suggestion,
  oftenOut: outDays[komoditas] >= OFTEN_OUT_DAYS,
  fromModel: sumber === 'model',
});

// null kalau layanan tim AI tidak dipakai, gagal, atau modelnya sedang tidak jalan.
const forecastByModel = async (store) => {
  if (store.nama_cabang !== SUPPORTED_BRANCH || !isStockModelReady()) return null;

  const today = getOperationalDate();
  const reports = (await listReportsForRecap({
    from: shiftDate(today, 1 - LOOKBACK_DAYS), to: today, branchId: store.id_store,
  })).filter(({ status }) => status === 'submitted');
  const fromReports = getReportHistory(reports);
  const history = fromReports.days >= REQUIRED_DAYS ? fromReports : getRecordedHistory();
  const date = shiftDate(history.to, 1);
  try {
    const { rows, usesModel, ...result } = await askService(date, history);
    if (!usesModel) return null;
    return {
      ...result, usesModel, date, source: history.source, from: history.from, to: history.to,
      totalRows: history.rows.length,
      estimatedRows: history.rows.filter(({ is_synthetic: estimated }) => estimated).length,
      reportDays: fromReports.days,
      requiredDays: REQUIRED_DAYS,
      items: rows.map((row) => toItem(row, history.outDays)),
    };
  } catch (error) {
    console.error('Prediksi model AI gagal, memakai rata-rata 28 hari:', error.message);
    return null;
  }
};

// Sama untuk semua cabang: rata-rata dari laporan di website, jadi angkanya sejalan dengan rekomendasi kiriman di bawahnya.
const forecastByAverage = async (store) => {
  const { ready, date, from, lastReportDate, usesOldReports, materials } = await getForecast({ branchId: store.id_store });
  const average = { usesModel: false, modelVersion: null, summary: null };
  if (ready) {
    return {
      ...average, source: 'reports', date, from, to: lastReportDate,
      items: materials.map(({ name, average: prediction, prepare: suggestion, oftenOut }) => ({
        name, prediction, suggestion, oftenOut, fromModel: false,
      })),
      // Sisa stok dari laporan lama sudah tidak berlaku, jadi tidak ikut diringkas.
      enough: usesOldReports ? [] : materials.filter(({ suggestion }) => suggestion === 0).map(({ name }) => name),
    };
  }
  if (store.nama_cabang !== SUPPORTED_BRANCH) return { ...average, items: [] };

  const history = getRecordedHistory();
  return {
    ...average, source: history.source, date: shiftDate(history.to, 1), from: history.from, to: history.to,
    items: averageForecast(history).map((row) => toItem(row, history.outDays)),
  };
};

const summarize = (store, items, enough = []) => summarizeStock({
  cabang: store.nama_cabang,
  paling_dibutuhkan: items.slice(0, TOP_MENUS).map(({ name, prediction, suggestion }) => ({
    menu: name, perkiraan_terpakai: Math.round(prediction), siapkan: suggestion,
  })),
  menu_sering_habis: items.filter(({ oftenOut }) => oftenOut).slice(0, TOP_MENUS).map(({ name }) => name),
  masih_cukup: enough.slice(0, TOP_MENUS),
});

export const getModelForecast = async ({ branchId }) => {
  const [store] = pickStores(await getListedStores(), branchId);
  if (!store) throw httpError(404, 'Belum ada cabang yang terdaftar.');

  const { enough, ...forecast } = await forecastByModel(store) ?? await forecastByAverage(store);
  const items = forecast.items.toSorted((first, second) => second.suggestion - first.suggestion);
  return {
    branchId: store.id_store,
    branchName: store.nama_cabang,
    ...forecast,
    items,
    summary: forecast.summary ?? (items.length ? await summarize(store, items, enough) : null),
  };
};
