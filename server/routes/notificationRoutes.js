import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
} from "../controllers/notificationController.js";

const router = express.Router();

// Get notifications for the logged-in user
router.get("/", verifyToken, getMyNotifications);

// Mark all notifications as read (must be before /:id routes)
router.patch("/read-all", verifyToken, markAllNotificationsAsRead);

// Mark one notification as read
router.patch("/:id/read", verifyToken, markNotificationAsRead);

// Delete one notification
router.delete("/:id", verifyToken, deleteNotification);

// Clear all notifications for the logged-in user
router.delete("/", verifyToken, clearAllNotifications);

export default router;
