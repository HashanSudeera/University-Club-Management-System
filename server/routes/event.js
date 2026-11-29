import express from "express";
import { verifyToken, authorize } from "../middleware/authMiddleware.js";

import {
  createEvent,
  getAllEvents,
  getEventById,
  registerForEvent,
  markEventAttendance,
  submitEventFeedback,
  volunteerForEvent,
} from "../controllers/eventController.js";

const router = express.Router();

// Public routes (anyone can view events)
router.get("/", getAllEvents);
router.get("/:id", getEventById);

// Protected routes secured with CASL RBAC
router.post("/create", verifyToken, authorize("create", "Event"), createEvent);
router.post("/:eventId/register", verifyToken, authorize("register", "Event"), registerForEvent);
router.post("/:eventId/attend", verifyToken, authorize("attend", "Event"), markEventAttendance);
router.post("/:eventId/feedback", verifyToken, authorize("feedback", "Event"), submitEventFeedback);
router.post("/:eventId/volunteer", verifyToken, authorize("volunteer", "Event"), volunteerForEvent);

export default router;
