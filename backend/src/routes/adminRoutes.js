import { Router } from 'express';
import {
  checkReportId, getAdminReport, listAdminReports, requestRevision,
} from '../controllers/reportController.js';
import { authorizeRoles, loadAccount, verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();
router.param('id_report', checkReportId);
router.use(verifyToken, loadAccount, authorizeRoles('admin_pusat'));

router.get('/reports', listAdminReports);
router.get('/reports/:id_report', getAdminReport);
router.patch('/reports/:id_report/revision', requestRevision);

export default router;
