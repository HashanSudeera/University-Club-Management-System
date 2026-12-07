import express from "express";

import {
  createClub,
  resubmitClub,
  getExploreClubs,
} from "../controllers/clubController.js";

import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get approved clubs for Explore Page
router.get("/explore", getExploreClubs);

// Create a new club
router.post("/", verifyToken, verifyRole("Club Admin"), createClub);

// Resubmit a rejected club
router.patch(
  "/:clubId/resubmit",
  verifyToken,
  verifyRole("Club Admin"),
  resubmitClub,
);

export default router;
