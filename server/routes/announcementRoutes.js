
import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import {
  getMyClubAnnouncements
} from "../controllers/announcementController.js";

const router = express.Router();

// Get announcements from clubs joined by the logged-in user
router.get(
  "/my-clubs",
  verifyToken,
  getMyClubAnnouncements
);

export default router;
