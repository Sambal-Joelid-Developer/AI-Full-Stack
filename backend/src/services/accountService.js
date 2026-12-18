import bcrypt from 'bcryptjs';
import {
  branchHasReports, createBranch, deleteBranch, findBranch, hideBranch, listBranches, updateBranch,
} from '../models/storeModel.js';
import {
  createUser, deletePic, findPic, findPicByStore, findUserByEmail, listPics, updatePic, updateUserPassword,
} from '../models/userModel.js';
import { httpError } from '../utils/httpError.js';
import { imageUrl } from '../utils/imageType.js';
import { isUuid } from '../utils/validate.js';

const getBranch = async (idStore) => {
  const branch = await findBranch(idStore);
  if (!branch) throw httpError(404, 'Cabang tidak ditemukan.');
  return branch;
};

const getPic = async (idUser) => {
  const pic = isUuid(idUser) ? await findPic(idUser) : null;
  if (!pic) throw httpError(404, 'Akun PIC tidak ditemukan.');
  return pic;
};

const PIC_TAKEN = 'Cabang ini sudah punya PIC. Ubah atau hapus PIC yang ada.';

// Satu cabang satu PIC. Dicek di sini supaya pesannya jelas; index unik di database (migrasi 010)
// tetap menjaga kalau dua admin menyimpan bersamaan.
const ensureStoreFree = async (idStore, exceptUserId) => {
  if (idStore && await findPicByStore(idStore, exceptUserId)) throw httpError(409, PIC_TAKEN);
};
const catchTaken = (error) => {
  if (error.code === '23505' && error.constraint === 'users_one_pic_per_store') throw httpError(409, PIC_TAKEN);
  throw error;
};

// "Tebet Timur" menjadi "cabang-tebet-timur", sama dengan pola ID cabang yang sudah ada.
const toStoreId = (name) => (
  `cabang-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`.slice(0, 50)
);

const withImage = (branch) => ({ ...branch, image_url: imageUrl(branch.id_image) });
// Foto yang ditunjuk tidak ada di tabel images.
const catchMissingPhoto = (error) => {
  if (error.code === '23503' && error.constraint?.includes('id_image')) throw httpError(400, 'Foto tidak ditemukan. Unggah ulang fotonya.');
  throw error;
};

export const getBranches = async () => (await listBranches()).map(withImage);

export const registerBranch = async (value) => {
  const branch = await createBranch({ id_store: toStoreId(value.nama_cabang), ...value }).catch(catchMissingPhoto);
  if (!branch) throw httpError(409, 'Nama cabang ini sudah dipakai.');
  return withImage(branch);
};

export const changeBranch = async (idStore, value) => (
  withImage(await updateBranch({ ...await getBranch(idStore), ...value }).catch(catchMissingPhoto))
);

// PIC harus dipindah/dihapus dulu. Cabang yang punya laporan cuma disembunyikan supaya laporannya tidak hilang.
export const removeBranch = async (idStore) => {
  const { id_store } = await getBranch(idStore);
  if (await findPicByStore(id_store)) throw httpError(409, 'Pindahkan atau hapus PIC cabang ini dulu.');
  if (await branchHasReports(id_store)) {
    await hideBranch(id_store);
    return { hidden: true };
  }
  try {
    await deleteBranch(id_store);
    return { hidden: false };
  } catch (error) {
    // laporan pertama masuk tepat saat dihapus: sembunyikan saja
    if (error.code !== '23503') throw error;
    await hideBranch(id_store);
    return { hidden: true };
  }
};

export const getPics = () => listPics();

export const registerPic = async ({ password, ...value }) => {
  if (value.id_store) await getBranch(value.id_store);
  if (await findUserByEmail(value.email)) throw httpError(409, 'Email ini sudah dipakai akun lain.');
  await ensureStoreFree(value.id_store);

  const { id_user } = await createUser({
    ...value, role: 'pic_cabang', password_hash: await bcrypt.hash(password, 10),
  }).catch(catchTaken);
  return getPic(id_user);
};

export const changePic = async (idUser, value) => {
  const pic = await getPic(idUser);
  if (value.id_store) await getBranch(value.id_store);
  await ensureStoreFree(value.id_store, pic.id_user);
  await updatePic({ ...pic, ...value }).catch(catchTaken);
  return getPic(idUser);
};

export const removePic = async (idUser) => {
  const { id_user } = await getPic(idUser);
  await deletePic(id_user);
};

export const changePicPassword = async (idUser, password) => {
  const { id_user } = await getPic(idUser);
  await updateUserPassword(id_user, await bcrypt.hash(password, 10));
};
