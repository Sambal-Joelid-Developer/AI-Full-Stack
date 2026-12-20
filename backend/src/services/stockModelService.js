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

// Kalau layanan tim AI tidak dipakai atau gagal, angkanya dari rata-rata 28 hari.
const predict = async (date, history) => {
  if (isStockModelReady()) {
    try {
      return await askService(date, history);
    } catch (error) {
      console.error('Prediksi model AI gagal, memakai rata-rata 28 hari:', error.message);
    }
  }
  return { modelVersion: null, usesModel: false, rows: averageForecast(history), summary: null };
};

const forecastCervino = async (store, reports) => {
  const fromReports = getReportHistory(reports);
  const history = fromReports.days >= REQUIRED_DAYS ? fromReports : getRecordedHistory();
  const date = shiftDate(history.to, 1);
  const { rows, summary, ...model } = await predict(date, history);

  const items = rows.map(({ komoditas, prediksi, saran_stok: suggestion, sumber }) => ({
    name: menuName(komoditas),
    prediction: Math.round(prediksi * 10) / 10,
    suggestion,
    oftenOut: history.outDays[komoditas] >= OFTEN_OUT_DAYS,
    fromModel: sumber === 'model',
  })).sort((first, second) => second.suggestion - first.suggestion);

  return {
    supported: true,
    source: history.source,
    from: history.from,
    to: history.to,
    totalRows: history.rows.length,
    estimatedRows: history.rows.filter(({ is_synthetic: estimated }) => estimated).length,
    reportDays: fromReports.days,
    requiredDays: REQUIRED_DAYS,
    date,
    ...model,
    items,
    summary: summary ?? await summarizeStock({
      cabang: store.nama_cabang,
      paling_dibutuhkan: items.slice(0, TOP_MENUS).map(({ name, prediction, suggestion }) => ({
        menu: name, perkiraan_terpakai: Math.round(prediction), siapkan: suggestion,
      })),
      menu_sering_habis: items.filter(({ oftenOut }) => oftenOut).map(({ name }) => name),
    }),
  };
};

// Cabang lain diringkas dari rekomendasi kiriman di halaman yang sama.
const summarizeBranch = async (store) => {
  const { ready, materials } = await getForecast({ branchId: store.id_store });
  if (!ready || !materials.length) return null;

  return summarizeStock({
    cabang: store.nama_cabang,
    perlu_dikirim: materials.filter(({ suggestion }) => suggestion > 0)
      .sort((first, second) => second.suggestion - first.suggestion)
      .slice(0, TOP_MENUS)
      .map(({ name, unit, average, remaining, suggestion }) => ({
        bahan: name, satuan: unit, perkiraan_terpakai: Math.round(average), sisa: remaining, kirim: suggestion,
      })),
    masih_cukup: materials.filter(({ suggestion }) => suggestion === 0).map(({ name }) => name),
  });
};

export const getModelForecast = async ({ branchId }) => {
  const [store] = pickStores(await getListedStores(), branchId);
  if (!store) throw httpError(404, 'Belum ada cabang yang terdaftar.');
  const branch = { branchId: store.id_store, branchName: store.nama_cabang };
  if (store.nama_cabang !== SUPPORTED_BRANCH) return { ...branch, supported: false, summary: await summarizeBranch(store) };

  const today = getOperationalDate();
  const reports = (await listReportsForRecap({
    from: shiftDate(today, 1 - LOOKBACK_DAYS), to: today, branchId: store.id_store,
  })).filter(({ status }) => status === 'submitted');
  return { ...branch, ...await forecastCervino(store, reports) };
};
