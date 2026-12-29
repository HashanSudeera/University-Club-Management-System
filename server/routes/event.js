import express from "express";
import { verifyToken, authorize } from "../middleware/authMiddleware.js";
import upload from "../utils/uploadMiddleware.js";

import {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  registerForEvent,
  markEventAttendance,
  submitEventFeedback,
  volunteerForEvent,
} from "../controllers/eventController.js";

const router = express.Router();

// Public routes
router.get("/", getAllEvents);
router.get("/:id", getEventById);

// Protected routes secured with CASL RBAC
router.post("/create", verifyToken, authorize("create", "Event"), upload.single("poster"), createEvent);
router.put("/:id", verifyToken, authorize("update", "Event"), upload.single("poster"), updateEvent);
router.delete("/:id", verifyToken, authorize("delete", "Event"), deleteEvent);
router.post("/:eventId/register", verifyToken, authorize("register", "Event"), registerForEvent);
router.post("/:eventId/attend", verifyToken, authorize("attend", "Event"), markEventAttendance);
router.post("/:eventId/feedback", verifyToken, authorize("feedback", "Event"), submitEventFeedback);
router.post("/:eventId/volunteer", verifyToken, authorize("volunteer", "Event"), volunteerForEvent);

export default router;
