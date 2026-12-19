import express, { Router } from 'express';
import {
  checkSignature, checkWahaSignature, receiveWahaWebhook, receiveWebhook, verifyWebhook,
} from '../controllers/whatsappController.js';

// Dipanggil server Meta atau WAHA, bukan halaman web. Kirimannya bisa sampai 3 MB dan diperiksa tanda tangannya.
const router = Router();
router.get('/webhook', verifyWebhook);
router.post('/webhook', express.json({ limit: '3mb', verify: checkSignature }), receiveWebhook);
router.post('/waha', express.json({ limit: '3mb', verify: checkWahaSignature }), receiveWahaWebhook);

export default router;
