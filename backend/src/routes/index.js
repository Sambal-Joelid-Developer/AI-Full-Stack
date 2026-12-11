import { Router } from 'express';
import storeRoutes from './storeRoutes.js';
import authRoutes from './authRoutes.js';
import { listMenuItems } from '../controllers/menuController.js';

const router = Router();
router.use('/stores', storeRoutes);
router.use('/auth', authRoutes);
router.get('/menu', listMenuItems);

export default router;
