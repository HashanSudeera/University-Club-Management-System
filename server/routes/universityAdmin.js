
import express from "express";

import {
  createGlobalAnnouncement,
  getGlobalAnnouncements,
  updateGlobalAnnouncement,
  deleteGlobalAnnouncement
} from "../controllers/universityadminController.js";

import {
  verifyToken,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Create global announcement
router.post(
  "/announcements",
  verifyToken,
  authorize("manage", "Announcement"),
  createGlobalAnnouncement
);

// Get all global announcements
router.get(
  "/announcements",
  verifyToken,
  authorize("manage", "Announcement"),
  getGlobalAnnouncements
);

// Update global announcement
router.put(
  "/announcements/:id",
  verifyToken,
  authorize("manage", "Announcement"),
  updateGlobalAnnouncement
);

// Delete published global announcement
router.delete(
  "/announcements/:id",
  verifyToken,
  authorize("manage", "Announcement"),
  deleteGlobalAnnouncement
);

export default router;
