import express from "express";

import {
  getUserStats,
  getPendingClubRequests,
  getClubRequestDetails,
} from "../controllers/adminController.js";

import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/user-stats", verifyToken, verifyRole("Uni Admin"), getUserStats);

router.get(
  "/club-requests",
  verifyToken,
  verifyRole("Uni Admin"),
  getPendingClubRequests,
);

router.get(
  "/club-requests/:clubId",
  verifyToken,
  verifyRole("Uni Admin"),
  getClubRequestDetails,
);

export default router;
