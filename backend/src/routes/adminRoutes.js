import { Router } from 'express';
import {
  checkReportId, getAdminReport, listAdminReports, requestRevision,
} from '../controllers/reportController.js';
import {
  addBranch, addPic, deleteBranchById, deletePicAccount, editBranch, editPic, resetPicPassword, showBranches, showPics,
} from '../controllers/accountController.js';
import {
  downloadMonthlyRecap, downloadRecap, showDashboard, showForecast, showModelForecast, showRecap,
} from '../controllers/recapController.js';
import {
  editConversation, markRead, sendReply, showInbox, showMessages, simulateIncoming,
} from '../controllers/whatsappController.js';
import { readPhoto, uploadImage } from '../controllers/imageController.js';
import {
  addMenuItem, copyMenu, deleteMenuItem, editMenuItem, setMenuPrice, showAdminMenu, unlistMenuItem,
} from '../controllers/menuController.js';
import { authorizeRoles, loadAccount, verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();
router.param('id_report', checkReportId);
router.use(verifyToken, loadAccount, authorizeRoles('admin_pusat'));

router.get('/dashboard', showDashboard);
router.get('/recap', showRecap);
router.get('/recap/excel', downloadRecap);
router.get('/recap/excel/monthly', downloadMonthlyRecap);
router.get('/forecast', showForecast);
router.get('/forecast/model', showModelForecast);

router.get('/reports', listAdminReports);
router.get('/reports/:id_report', getAdminReport);
router.patch('/reports/:id_report/revision', requestRevision);

router.get('/branches', showBranches);
router.post('/branches', addBranch);
router.patch('/branches/:id_store', editBranch);
router.delete('/branches/:id_store', deleteBranchById);

router.get('/pics', showPics);
router.post('/pics', addPic);
router.patch('/pics/:id_user', editPic);
router.delete('/pics/:id_user', deletePicAccount);
router.post('/pics/:id_user/password', resetPicPassword);

router.post('/images', readPhoto, uploadImage);

router.get('/menu', showAdminMenu);
router.post('/menu', addMenuItem);
router.post('/menu/copy', copyMenu);
router.patch('/menu/:id', editMenuItem);
router.delete('/menu/:id', deleteMenuItem);
router.put('/menu/:id/stores/:id_store', setMenuPrice);
router.delete('/menu/:id/stores/:id_store', unlistMenuItem);

router.get('/whatsapp', showInbox);
router.post('/whatsapp/simulation', simulateIncoming);
router.patch('/whatsapp/:id', editConversation);
router.get('/whatsapp/:id/messages', showMessages);
router.post('/whatsapp/:id/messages', sendReply);
router.post('/whatsapp/:id/read', markRead);

export default router;
