import express from 'express';
import { getUserStats } from '../controllers/adminController.js';
import { verifyToken, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/user-stats', verifyToken, authorize('read', 'PlatformStats'), getUserStats);

export default router;
