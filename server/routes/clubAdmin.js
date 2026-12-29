import express from "express";

import {
  getAdminClub,
  getJoinedClubs,
} from "../controllers/clubadminController.js";

import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get clubs created by the logged-in Club Admin
router.get("/my-clubs", verifyToken, verifyRole("Club Admin"), getAdminClub);

// Get clubs joined by the logged-in Club Admin
router.get(
  "/joined-clubs",
  verifyToken,
  verifyRole("Club Admin"),
  getJoinedClubs,

import express from 'express';

import {
  getAdminClub,
  createAnnouncement,
  updateAnnouncement,
  publishAnnouncement,
  deleteAnnouncement,
  getAdminAnnouncements
} from '../controllers/clubadminController.js';

import {
  verifyToken,
  authorize
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Get all announcements
router.get(
  '/announcements',
  verifyToken,
  authorize('manage', 'ClubManagementConsole'),
  getAdminAnnouncements
);

// Create announcement
router.post(
  '/announcements',
  verifyToken,
  authorize('manage', 'ClubManagementConsole'),
  createAnnouncement
);

// Edit announcement
router.put(
  '/announcements/:announcementId',
  verifyToken,
  authorize('manage', 'ClubManagementConsole'),
  updateAnnouncement
);

// Publish announcement
router.patch(
  '/announcements/:announcementId/publish',
  verifyToken,
  authorize('manage', 'ClubManagementConsole'),
  publishAnnouncement
);

// Delete published announcement
router.delete(
  '/announcements/:announcementId',
  verifyToken,
  authorize('manage', 'ClubManagementConsole'),
  deleteAnnouncement
);

// Get admin club dashboard
router.get(
  '/:adminId',
  verifyToken,
  authorize('manage', 'ClubManagementConsole'),
  getAdminClub
);

export default router;
