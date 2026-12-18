import { Router } from 'express';
import storeRoutes from './storeRoutes.js';
import authRoutes from './authRoutes.js';
import reportRoutes from './reportRoutes.js';
import adminRoutes from './adminRoutes.js';
import { listMenuItems } from '../controllers/menuController.js';
import { showImage } from '../controllers/imageController.js';

const router = Router();
router.use('/stores', storeRoutes);
router.use('/auth', authRoutes);
router.use('/reports', reportRoutes);
router.use('/admin', adminRoutes);
router.get('/menu', listMenuItems);
router.get('/images/:id', showImage);

export default router;
