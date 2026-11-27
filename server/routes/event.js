import express from "express";
import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

import {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  registerForEvent
} from "../controllers/eventController.js";

const router = express.Router();

// Public routes
router.get("/", getAllEvents);
router.get("/:id", getEventById);

// Protected routes
router.post("/create", verifyToken, verifyRole("Club Admin"), createEvent);
router.put("/:id", verifyToken, verifyRole("Club Admin"), updateEvent); // 👈 Allows creator admin to save form questions
router.post("/:eventId/register", verifyToken, registerForEvent);

export default router;