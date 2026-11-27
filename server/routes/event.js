import express from "express";
import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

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

// Protected routes (user must be logged in with verifyToken)
router.post("/create", verifyToken, verifyRole("Club Admin", "Uni Admin"), createEvent);
router.post("/:eventId/register", verifyToken, registerForEvent);
router.post("/:eventId/attend", verifyToken, markEventAttendance);
router.post("/:eventId/feedback", verifyToken, submitEventFeedback);
router.post("/:eventId/volunteer", verifyToken, volunteerForEvent);

export default router;
