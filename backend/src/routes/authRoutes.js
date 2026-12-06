import { Router } from 'express';
import { signup, login, getMe } from '../controllers/authController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();
router.post('/signup', signup);
router.post('/register', signup);
router.post('/login', login);
router.get('/me', verifyToken, getMe);

export default router;