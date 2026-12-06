import { Router } from 'express';
import { listStores } from '../controllers/storeController.js';

const router = Router();
router.get('/', listStores);

export default router;