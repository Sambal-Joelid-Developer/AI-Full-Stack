import { Router } from 'express';
import storeRoutes from './storeRoutes.js';
import authRoutes from './authRoutes.js';

const router = Router();
router.use('/stores', storeRoutes);
router.use('/auth', authRoutes);

export default router;