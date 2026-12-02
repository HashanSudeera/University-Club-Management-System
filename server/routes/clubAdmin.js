import express from "express";

import {
  getAdminClub,
  getJoinedClubs,
} from "../controllers/clubadminController.js";

import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get clubs created by the logged-in Club Admin
router.get("/my-clubs", verifyToken, verifyRole("Club Admin"), getAdminClub);

// Get clubs joined by the logged-in Club Admin
router.get(
  "/joined-clubs",
  verifyToken,
  verifyRole("Club Admin"),
  getJoinedClubs,
);

export default router;
