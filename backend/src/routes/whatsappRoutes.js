import express, { Router } from 'express';
import { checkSignature, receiveWebhook, verifyWebhook } from '../controllers/whatsappController.js';

// Dipanggil server Meta, bukan halaman web. Kirimannya bisa sampai 3 MB dan diperiksa tanda tangannya.
const router = Router();
router.get('/webhook', verifyWebhook);
router.post('/webhook', express.json({ limit: '3mb', verify: checkSignature }), receiveWebhook);

export default router;
