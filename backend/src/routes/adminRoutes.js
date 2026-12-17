import { Router } from 'express';
import {
  checkReportId, getAdminReport, listAdminReports, requestRevision,
} from '../controllers/reportController.js';
import {
  addBranch, addPic, editBranch, editPic, resetPicPassword, showBranches, showPics,
} from '../controllers/accountController.js';
import { downloadRecap, showDashboard, showForecast, showRecap } from '../controllers/recapController.js';
import { authorizeRoles, loadAccount, verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();
router.param('id_report', checkReportId);
router.use(verifyToken, loadAccount, authorizeRoles('admin_pusat'));

router.get('/dashboard', showDashboard);
router.get('/recap', showRecap);
router.get('/recap/excel', downloadRecap);
router.get('/forecast', showForecast);

router.get('/reports', listAdminReports);
router.get('/reports/:id_report', getAdminReport);
router.patch('/reports/:id_report/revision', requestRevision);

router.get('/branches', showBranches);
router.post('/branches', addBranch);
router.patch('/branches/:id_store', editBranch);

router.get('/pics', showPics);
router.post('/pics', addPic);
router.patch('/pics/:id_user', editPic);
router.post('/pics/:id_user/password', resetPicPassword);

export default router;
