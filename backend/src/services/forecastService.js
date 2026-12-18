import { listReportsForRecap } from '../models/reportModel.js';
import { getListedStores } from '../models/storeModel.js';
import { httpError } from '../utils/httpError.js';
import { getDatesBetween, getOperationalDate, shiftDate } from '../utils/reportDate.js';
import { groupMaterials } from '../utils/recapSummary.js';
import { pickStores, toBranches } from './recapService.js';

// Rata-rata 28 hari, sama dengan pembanding di evaluasi model Cervino.
const WINDOW_DAYS = 28;
const MINIMUM_DAYS = 7;
const HISTORY_DAYS = 14;
const FORECAST_DAYS = 7;

const oneDecimal = (value) => Math.round(value * 10) / 10;
// Bahan timbangan dibulatkan ke setengah kilo, sisanya ke satuan utuh. Selalu ke atas supaya tidak kurang.
const roundUp = (value, unit) => {
  const step = /^(kg|liter|l)$/i.test(unit) ? 0.5 : 1;
  return Math.ceil(oneDecimal(value) / step) * step;
};

const forecastMaterial = (days, today) => {
  const { name, unit, remaining } = days.at(-1);
  const average = days.reduce((total, { used }) => total + used, 0) / days.length;
  const usedOn = new Map(days.map(({ date, used }) => [date, used]));

  return {
    name,
    unit,
    average: oneDecimal(average),
    remaining,
    suggestion: roundUp(Math.max(0, average - remaining), unit),
    history: getDatesBetween(shiftDate(today, 1 - HISTORY_DAYS), today)
      .map((date) => ({ date, used: usedOn.get(date) ?? null })),
    forecast: getDatesBetween(shiftDate(today, 1), shiftDate(today, FORECAST_DAYS))
      .map((date) => ({ date, value: oneDecimal(average) })),
  };
};

export const getForecast = async ({ branchId }) => {
  const stores = await getListedStores();
  const [store] = pickStores(stores, branchId);
  if (!store) throw httpError(404, 'Belum ada cabang yang terdaftar.');

  const today = getOperationalDate();
  const reports = (await listReportsForRecap({
    from: shiftDate(today, 1 - WINDOW_DAYS), to: today, branchId: store.id_store,
  })).filter(({ status }) => status === 'submitted');
  const ready = reports.length >= MINIMUM_DAYS;

  return {
    branches: toBranches(stores),
    branchId: store.id_store,
    branchName: store.nama_cabang,
    minimumDays: MINIMUM_DAYS,
    availableDays: reports.length,
    lastReportDate: reports.at(-1)?.date ?? null,
    ready,
    materials: ready
      ? groupMaterials(reports).filter((days) => days.length >= MINIMUM_DAYS).map((days) => forecastMaterial(days, today))
      : [],
  };
};
