import express from "express";
import {
  getUserStats,
  getPendingClubRequests,
  getClubRequestDetails,
  approveClubRequest,
  rejectClubRequest,
  getAllClubsForAdmin,
  toggleClubVisibility,
  deleteClubByAdmin,
} from "../controllers/adminController.js";
import { verifyToken, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// User Statistics
router.get(
  "/user-stats",
  verifyToken,
  authorize("read", "PlatformStats"),
  getUserStats
);

// Get Pending Club Requests
router.get(
  "/club-requests",
  verifyToken,
  authorize("manage", "ClubAdminRequest"),
  getPendingClubRequests
);

// Get Single Club Request Details
router.get(
  "/club-requests/:clubId",
  verifyToken,
  authorize("manage", "ClubAdminRequest"),
  getClubRequestDetails
);

// Approve Club Request
router.patch(
  "/club-requests/:clubId/approve",
  verifyToken,
  authorize("manage", "ClubAdminRequest"),
  approveClubRequest
);

// Reject Club Request
router.patch(
  "/club-requests/:clubId/reject",
  verifyToken,
  authorize("manage", "ClubAdminRequest"),
  rejectClubRequest
);

// Get All Clubs (for University Admin visibility & delete management)
router.get(
  "/clubs",
  verifyToken,
  authorize("manage", "ClubAdminRequest"),
  getAllClubsForAdmin
);

// Toggle / Set Club Visibility
router.patch(
  "/clubs/:clubId/visibility",
  verifyToken,
  authorize("manage", "ClubAdminRequest"),
  toggleClubVisibility
);

// Permanently Delete Club
router.delete(
  "/clubs/:clubId",
  verifyToken,
  authorize("manage", "ClubAdminRequest"),
  deleteClubByAdmin
);

export default router;
