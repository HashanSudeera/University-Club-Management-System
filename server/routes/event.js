import express from "express";
import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";
import upload from "../utils/uploadMiddleware.js";

import {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  registerForEvent
} from "../controllers/eventController.js";

const router = express.Router();

// Public routes
router.get("/", getAllEvents);
router.get("/:id", getEventById);

// Protected routes (Club Admin only)
router.post("/create", verifyToken, verifyRole("Club Admin"), upload.single("poster"), createEvent);
router.put("/:id", verifyToken, verifyRole("Club Admin"), upload.single("poster"), updateEvent);
router.delete("/:id", verifyToken, verifyRole("Club Admin"), deleteEvent);
router.post("/:eventId/register", verifyToken, registerForEvent);

export default router;
