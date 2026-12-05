
import express from "express";

import { verifyToken } from "../middleware/authMiddleware.js";

import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} from "../controllers/notificationController.js";

const router = express.Router();

// Get notifications for the logged-in student
router.get("/", verifyToken, getMyNotifications);

// Mark one notification as read
router.patch("/:id/read", verifyToken, markNotificationAsRead);

// Mark all notifications as read
router.patch("/read-all", verifyToken, markAllNotificationsAsRead);

export default router;
