import express from "express";
import {
  registerForEvent,
  getEventParticipants,
  getMyRegistrations,
  cancelRegistration,
  verifyAndCheckIn,
  toggleCheckInManual,
  updateCrewApproval,
  getOrganizingCommittee,
} from "../controllers/eventRegisterController.js";
import { verifyToken, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", verifyToken, authorize("register", "Event"), registerForEvent);
router.get("/my", verifyToken, authorize("register", "Event"), getMyRegistrations);
router.delete("/:regId", verifyToken, cancelRegistration);
router.get("/event/:eventId", verifyToken, authorize("manageParticipants", "Event"), getEventParticipants);

//  Organizing Committee Endpoints
router.get("/event/:eventId/committee", verifyToken, authorize("read", "Event"), getOrganizingCommittee);
router.patch("/:id/crew-status", verifyToken, authorize("manageParticipants", "Event"), updateCrewApproval);

// Attendance & QR Verification Endpoints (CASL RBAC)
router.post("/verify-checkin", verifyToken, authorize("checkIn", "Event"), verifyAndCheckIn);
router.patch("/:id/toggle-checkin", verifyToken, authorize("checkIn", "Event"), toggleCheckInManual);

export default router;