
import express from "express";

import {
  getUserStats,
  getPendingClubRequests,
  getClubRequestDetails,
  approveClubRequest,
  rejectClubRequest,
} from "../controllers/adminController.js";

import {
  verifyToken,
  verifyRole
} from "../middleware/authMiddleware.js";

const router = express.Router();

// User Statistics
router.get(
  "/user-stats",
  verifyToken,
  verifyRole("Uni Admin"),
  getUserStats
);

// Get Pending Club Requests
router.get(
  "/club-requests",
  verifyToken,
  verifyRole("Uni Admin"),
  getPendingClubRequests
);

// Get Single Club Request Details
router.get(
  "/club-requests/:clubId",
  verifyToken,
  verifyRole("Uni Admin"),
  getClubRequestDetails
);

// Approve Club Request
router.patch(
  "/club-requests/:clubId/approve",
  verifyToken,
  verifyRole("Uni Admin"),
  approveClubRequest
);

// Reject Club Request
router.patch(
  "/club-requests/:clubId/reject",
  verifyToken,
  verifyRole("Uni Admin"),
  rejectClubRequest
);
import express from 'express';
import { getUserStats } from '../controllers/adminController.js';
import { verifyToken, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/user-stats', verifyToken, authorize('read', 'PlatformStats'), getUserStats);

export default router;
