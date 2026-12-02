import express from "express";

import { createClub, resubmitClub } from "../controllers/clubController.js";

import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

const router = express.Router();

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
