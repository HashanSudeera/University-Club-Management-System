import express from 'express';
import { getAdminClub } from '../controllers/clubadminController.js';
import { verifyToken, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/:adminId', verifyToken, authorize('manage', 'ClubManagementConsole'), getAdminClub);

export default router;
