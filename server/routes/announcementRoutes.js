
import express from "express";

import { verifyToken, authorize } from "../middleware/authMiddleware.js";

import {
  getMyClubAnnouncements,
  markAnnouncementRead,
  markAnnouncementUnread
} from "../controllers/announcementController.js";

const router = express.Router();

// Get published announcements with read/unread status
router.get(
  "/my-clubs",
  verifyToken,
  authorize("read", "Announcement"),
  getMyClubAnnouncements
);

// Mark announcement as READ
router.put(
  "/:announcementId/read",
  verifyToken,
  authorize("trackRead", "Announcement"),
  markAnnouncementRead
);

// Mark announcement as UNREAD
router.delete(
  "/:announcementId/read",
  verifyToken,
  authorize("trackRead", "Announcement"),
  markAnnouncementUnread
);

export default router;
