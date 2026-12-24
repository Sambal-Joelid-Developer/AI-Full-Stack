import { getForecast } from '../services/forecastService.js';
import { getDashboard, getMonthlyReports, getRecap } from '../services/recapService.js';
import { getModelForecast } from '../services/stockModelService.js';
import { dashboardSchema, forecastSchema, monthlyRecapSchema, recapSchema } from '../utils/adminValidators.js';
import { createMonthlyExcel } from '../utils/monthlyExcel.js';
import { createRecapExcel } from '../utils/recapExcel.js';
import { validate } from '../utils/validate.js';

export const showDashboard = async (req, res) => {
  res.json({ status: 'success', data: await getDashboard(validate(dashboardSchema, req.query)) });
};

export const showRecap = async (req, res) => {
  res.json({ status: 'success', data: await getRecap(validate(recapSchema, req.query)) });
};

const sendExcel = (res, name, content) => res
  .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  .attachment(`${name}.xlsx`)
  .send(Buffer.from(content));

export const downloadRecap = async (req, res) => {
  const recap = await getRecap(validate(recapSchema, req.query));
  sendExcel(res, `rekap-sambal-joelid-${recap.from}-${recap.to}`, await createRecapExcel(recap));
};

export const downloadMonthlyRecap = async (req, res) => {
  const reports = await getMonthlyReports(validate(monthlyRecapSchema, req.query));
  const branch = reports.branchName.toLowerCase().replace(/[^a-z\d]+/g, '-');
  sendExcel(res, `laporan-${branch}-${reports.month}`, await createMonthlyExcel(reports));
};

export const showForecast = async (req, res) => {
  res.json({ status: 'success', data: await getForecast(validate(forecastSchema, req.query)) });
};

export const showModelForecast = async (req, res) => {
  res.json({ status: 'success', data: await getModelForecast(validate(forecastSchema, req.query)) });
};
