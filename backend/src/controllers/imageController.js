import express from 'express';
import { findImage, saveImage } from '../models/imageModel.js';
import { httpError } from '../utils/httpError.js';
import { detectImageType, imageUrl } from '../utils/imageType.js';
import { isUuid } from '../utils/validate.js';

const MAX_SIZE = '300kb';

// Isi kiriman dibaca mentah apa pun labelnya; jenisnya dicek dari isi di uploadImage.
const rawPhoto = express.raw({ type: () => true, limit: MAX_SIZE });
export const readPhoto = (req, res, next) => rawPhoto(req, res, (error) => {
  if (error?.type === 'entity.too.large') return next(httpError(413, 'Ukuran foto maksimal 300 KB.'));
  return next(error);
});

export const uploadImage = async (req, res) => {
  const mime = detectImageType(req.body);
  if (!mime) throw httpError(415, 'File harus berupa foto JPG, PNG, atau WebP.');
  const { id_image } = await saveImage({ mime, data: req.body });
  res.status(201).json({ status: 'success', message: 'Foto tersimpan.', data: { id_image, url: imageUrl(id_image) } });
};

export const showImage = async (req, res) => {
  const image = isUuid(req.params.id) ? await findImage(req.params.id) : null;
  if (!image) throw httpError(404, 'Foto tidak ditemukan.');
  // Foto tidak pernah diubah (ganti foto = ID baru), jadi boleh disimpan browser & CDN selamanya.
  res.set({
    'Content-Type': image.mime,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(image.data);
};
