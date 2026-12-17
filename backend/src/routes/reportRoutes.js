import { Router } from 'express';
import {
  checkReportId, createReport, getDailyReport, saveReport, submitReport,
} from '../controllers/reportController.js';
import { authorizeRoles, loadAccount, requireStore, verifyToken } from '../middlewares/authMiddleware.js';

// Laporan harian cabang. PIC cuma bisa menyentuh laporan cabangnya sendiri.
const router = Router();
router.param('id_report', checkReportId);
router.use(verifyToken, loadAccount, authorizeRoles('pic_cabang'), requireStore);

router.get('/closing', getDailyReport);
router.post('/opening', createReport);
router.patch('/:id_report/closing', saveReport);
router.post('/:id_report/submit', submitReport);

export default router;
