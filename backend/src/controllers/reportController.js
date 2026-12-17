import * as reportService from '../services/reportService.js';
import { httpError } from '../utils/httpError.js';
import {
  createReportSchema, reportDateSchema, revisionSchema, saveReportSchema, submitReportSchema,
} from '../utils/reportValidators.js';

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

const validate = (schema, data) => {
  const { error, value } = schema.validate(data);
  if (error) throw httpError(400, error.details[0].message);
  return value;
};

// Dipasang di router untuk setiap :id_report. ID yang bentuknya salah pasti tidak ada di database.
export const checkReportId = (_req, _res, next, idReport) => {
  next(UUID.test(idReport) ? undefined : httpError(404, 'Laporan tidak ditemukan.'));
};

// Error dari fungsi-fungsi di bawah dijawab oleh penangkap error di app.js.
export const getDailyReport = async (req, res) => {
  const { date } = validate(reportDateSchema, req.query);
  res.json({ status: 'success', data: await reportService.getDailyReport(req.user.id_store, date) });
};

export const createReport = async (req, res) => {
  const data = await reportService.startReport(req.user, validate(createReportSchema, req.body));
  res.status(201).json({ status: 'success', message: 'Laporan tersimpan.', data });
};

export const saveReport = async (req, res) => {
  const value = validate(saveReportSchema, req.body);
  const data = await reportService.updateReport(req.user, req.params.id_report, value);
  res.json({ status: 'success', message: 'Laporan tersimpan.', data });
};

export const submitReport = async (req, res) => {
  const value = validate(submitReportSchema, req.body);
  const data = await reportService.sendReport(req.user, req.params.id_report, value);
  res.json({ status: 'success', message: 'Laporan terkirim ke Admin Pusat.', data });
};

export const listAdminReports = async (_req, res) => {
  res.json({ status: 'success', data: await reportService.getAdminReports() });
};

export const getAdminReport = async (req, res) => {
  res.json({ status: 'success', data: await reportService.getAdminReport(req.params.id_report) });
};

export const requestRevision = async (req, res) => {
  const value = validate(revisionSchema, req.body);
  const data = await reportService.requestRevision(req.params.id_report, value);
  res.json({ status: 'success', message: 'Permintaan revisi terkirim ke PIC.', data });
};
