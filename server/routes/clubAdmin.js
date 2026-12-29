import express from "express";
import {
  getAdminClub,
  getMyAdminClubs,
  getJoinedClubs,
  createAnnouncement,
  updateAnnouncement,
  publishAnnouncement,
  deleteAnnouncement,
  getAdminAnnouncements,
} from "../controllers/clubadminController.js";
import { verifyToken, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get clubs created/managed by the logged-in Club Admin
router.get(
  "/my-clubs",
  verifyToken,
  authorize("manage", "ClubManagementConsole"),
  getMyAdminClubs
);

// Get clubs joined by the logged-in Club Admin
router.get(
  "/joined-clubs",
  verifyToken,
  authorize("manage", "ClubManagementConsole"),
  getJoinedClubs
);

// Get all announcements
router.get(
  "/announcements",
  verifyToken,
  authorize("manage", "ClubManagementConsole"),
  getAdminAnnouncements
);

// Create announcement
router.post(
  "/announcements",
  verifyToken,
  authorize("manage", "ClubManagementConsole"),
  createAnnouncement
);

// Edit announcement
router.put(
  "/announcements/:announcementId",
  verifyToken,
  authorize("manage", "ClubManagementConsole"),
  updateAnnouncement
);

// Publish announcement
router.patch(
  "/announcements/:announcementId/publish",
  verifyToken,
  authorize("manage", "ClubManagementConsole"),
  publishAnnouncement
);

// Delete published announcement
router.delete(
  "/announcements/:announcementId",
  verifyToken,
  authorize("manage", "ClubManagementConsole"),
  deleteAnnouncement
);

// Get admin club dashboard
router.get(
  "/:adminId",
  verifyToken,
  authorize("manage", "ClubManagementConsole"),
  getAdminClub
);

export default router;
