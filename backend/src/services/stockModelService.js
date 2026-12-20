import { createHash } from 'node:crypto';
import { listReportsForRecap } from '../models/reportModel.js';
import { getListedStores } from '../models/storeModel.js';
import { httpError } from '../utils/httpError.js';
import { getRecordedHistory, getReportHistory, menuName, REQUIRED_DAYS } from '../utils/modelHistory.js';
import { getOperationalDate, shiftDate } from '../utils/reportDate.js';
import { pickStores } from './recapService.js';
import { isStockModelReady, requestForecast, requestSummary } from './stockModelClient.js';

// Model dari tim AI baru dilatih dengan data Cervino.
const SUPPORTED_BRANCH = 'Cervino';
const SERVICE_LEVEL = 0.8;
const LOOKBACK_DAYS = 120;

// Riwayat yang sama selalu menghasilkan prediksi yang sama, jadi hasil terakhir disimpan
// supaya jatah Gemini tidak habis setiap halaman dibuka. Kuncinya ikut dihitung, jadi ganti kunci langsung dicoba.
let saved = { key: null, result: null };

const summarize = async (date, items) => {
  try {
    const { ringkasan, rekomendasi, sumber } = await requestSummary({
      cabang: SUPPORTED_BRANCH,
      tanggal: date,
      hasil: items.map(({ name, prediction, suggestion, oftenOut, fromModel }) => ({
        komoditas: name, prediksi: prediction, saran_stok: suggestion, sering_habis: oftenOut, sumber: fromModel ? 'model' : 'baseline',
      })),
    });
    return { text: ringkasan, recommendations: rekomendasi, byGemini: sumber === 'gemini' };
  } catch (error) {
    console.error('Ringkasan prediksi gagal dibuat:', error.message);
    return null;
  }
};

const predict = async ({ rows, daily, outDays, to }) => {
  const date = shiftDate(to, 1);
  const body = {
    cabang: SUPPORTED_BRANCH, tanggal: date, target_layanan: SERVICE_LEVEL,
    hari_habis_14: outDays, riwayat_komoditas: rows, riwayat_harian: daily,
  };
  const key = createHash('sha256').update(process.env.AI_SERVICE_API_KEY).update(JSON.stringify(body)).digest('hex');
  if (saved.key === key) return saved.result;

  const { versi_model: modelVersion, fallback, hasil } = await requestForecast(body);
  const items = hasil
    .map(({ komoditas, prediksi, saran_stok: suggestion, sering_habis: oftenOut, sumber }) => ({
      name: menuName(komoditas), prediction: Math.round(prediksi * 10) / 10, suggestion, oftenOut: Boolean(oftenOut), fromModel: sumber === 'model',
    }))
    .sort((first, second) => second.suggestion - first.suggestion);
  const result = { date, modelVersion, usesModel: !fallback, items, summary: await summarize(date, items) };

  if (result.usesModel && result.summary?.byGemini) saved = { key, result };
  return result;
};

// Penyebabnya dibedakan supaya Admin tahu harus menunggu atau memeriksa pengaturan.
const explainFailure = ({ name, status, code }) => {
  if (status === 401 || status === 403) return 'Kunci layanan AI ditolak. Periksa AI_SERVICE_API_KEY di server, harus sama dengan kunci dari tim AI.';
  if (status === 422) return `Layanan AI menolak data yang dikirim (${code}).`;
  if (!status && name === 'TypeError') return 'Layanan AI tidak bisa dihubungi. Periksa AI_SERVICE_URL di server.';
  return 'Layanan AI belum menjawab. Kalau lama tidak dipakai, layanannya butuh sekitar satu menit untuk bangun. Coba lagi sebentar lagi.';
};

export const getModelForecast = async ({ branchId }) => {
  const [store] = pickStores(await getListedStores(), branchId);
  if (!store) throw httpError(404, 'Belum ada cabang yang terdaftar.');
  const branch = { branchId: store.id_store, branchName: store.nama_cabang };
  if (store.nama_cabang !== SUPPORTED_BRANCH) return { ...branch, supported: false };
  if (!isStockModelReady()) throw httpError(424, 'Model AI belum disambungkan. Isi AI_SERVICE_API_KEY di server.');

  const today = getOperationalDate();
  const reports = (await listReportsForRecap({
    from: shiftDate(today, 1 - LOOKBACK_DAYS), to: today, branchId: store.id_store,
  })).filter(({ status }) => status === 'submitted');
  const fromReports = getReportHistory(reports);
  const history = fromReports.days >= REQUIRED_DAYS ? fromReports : getRecordedHistory();

  try {
    return {
      ...branch,
      supported: true,
      source: history.source,
      from: history.from,
      to: history.to,
      totalRows: history.rows.length,
      estimatedRows: history.rows.filter(({ is_synthetic: estimated }) => estimated).length,
      reportDays: fromReports.days,
      requiredDays: REQUIRED_DAYS,
      ...await predict(history),
    };
  } catch (error) {
    console.error('Prediksi model AI gagal:', error.message);
    throw httpError(424, explainFailure(error));
  }
};
