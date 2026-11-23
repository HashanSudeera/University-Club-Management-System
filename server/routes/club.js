import express from "express";

import { createClub, getClubById } from "../controllers/clubController.js";

import {
  verifyToken,
  verifyRole
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.post(
  "/",
  verifyToken,
  verifyRole("Club Admin"),
  createClub
);
router.get('/:id', getClubById);

export default router;