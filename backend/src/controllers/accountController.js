import * as accountService from '../services/accountService.js';
import {
  createBranchSchema, createPicSchema, passwordSchema, updateBranchSchema, updatePicSchema,
} from '../utils/adminValidators.js';
import { validate } from '../utils/validate.js';

export const showBranches = async (_req, res) => {
  res.json({ status: 'success', data: await accountService.getBranches() });
};

export const addBranch = async (req, res) => {
  const data = await accountService.registerBranch(validate(createBranchSchema, req.body));
  res.status(201).json({ status: 'success', message: 'Cabang ditambahkan.', data });
};

export const editBranch = async (req, res) => {
  const data = await accountService.changeBranch(req.params.id_store, validate(updateBranchSchema, req.body));
  res.json({ status: 'success', message: 'Info cabang tersimpan.', data });
};

export const deleteBranchById = async (req, res) => {
  const data = await accountService.removeBranch(req.params.id_store);
  const message = data.hidden ? 'Cabang disembunyikan. Laporan lamanya tetap tersimpan.' : 'Cabang dihapus.';
  res.json({ status: 'success', message, data });
};

export const showPics = async (_req, res) => {
  res.json({ status: 'success', data: await accountService.getPics() });
};

export const addPic = async (req, res) => {
  const data = await accountService.registerPic(validate(createPicSchema, req.body));
  res.status(201).json({ status: 'success', message: 'Akun PIC dibuat.', data });
};

export const editPic = async (req, res) => {
  const data = await accountService.changePic(req.params.id_user, validate(updatePicSchema, req.body));
  res.json({ status: 'success', message: 'Akun PIC tersimpan.', data });
};

export const resetPicPassword = async (req, res) => {
  const { password } = validate(passwordSchema, req.body);
  await accountService.changePicPassword(req.params.id_user, password);
  res.json({ status: 'success', message: 'Kata sandi PIC diganti.' });
};

export const deletePicAccount = async (req, res) => {
  await accountService.removePic(req.params.id_user);
  res.json({ status: 'success', message: 'Akun PIC dihapus.' });
};
