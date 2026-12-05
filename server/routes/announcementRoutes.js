
import express from "express";

import { verifyToken } from "../middleware/authMiddleware.js";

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
  getMyClubAnnouncements
);

// Mark announcement as READ
router.put(
  "/:announcementId/read",
  verifyToken,
  markAnnouncementRead
);

// Mark announcement as UNREAD
router.delete(
  "/:announcementId/read",
  verifyToken,
  markAnnouncementUnread
);

export default router;
