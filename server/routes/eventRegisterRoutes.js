import express from "express";
import {
  registerForEvent,
  getEventParticipants,
  getMyRegistrations,
  cancelRegistration,
  verifyAndCheckIn,
  toggleCheckInManual,
} from "../controllers/eventRegisterController.js";
import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", verifyToken, registerForEvent);
router.get("/my", verifyToken, getMyRegistrations);
router.delete("/:regId", verifyToken, cancelRegistration);
router.get("/event/:eventId", verifyToken, verifyRole("Club Admin"), getEventParticipants);

// 🛡️ Attendance & Verification Endpoints
router.post("/verify-checkin", verifyToken, verifyRole("Club Admin"), verifyAndCheckIn);
router.patch("/:id/toggle-checkin", verifyToken, verifyRole("Club Admin"), toggleCheckInManual);

export default router;
