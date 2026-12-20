import { getForecast } from '../services/forecastService.js';
import { getDashboard, getRecap } from '../services/recapService.js';
import { getModelForecast } from '../services/stockModelService.js';
import { dashboardSchema, forecastSchema, recapSchema } from '../utils/adminValidators.js';
import { createRecapExcel } from '../utils/recapExcel.js';
import { validate } from '../utils/validate.js';

export const showDashboard = async (req, res) => {
  res.json({ status: 'success', data: await getDashboard(validate(dashboardSchema, req.query)) });
};

export const showRecap = async (req, res) => {
  res.json({ status: 'success', data: await getRecap(validate(recapSchema, req.query)) });
};

export const downloadRecap = async (req, res) => {
  const recap = await getRecap(validate(recapSchema, req.query));
  res
    .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    .attachment(`rekap-sambal-joelid-${recap.from}-${recap.to}.xlsx`)
    .send(Buffer.from(await createRecapExcel(recap)));
};

export const showForecast = async (req, res) => {
  res.json({ status: 'success', data: await getForecast(validate(forecastSchema, req.query)) });
};

export const showModelForecast = async (req, res) => {
  res.json({ status: 'success', data: await getModelForecast(validate(forecastSchema, req.query)) });
};
