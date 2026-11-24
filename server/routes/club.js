import express from "express";

import { createClub, getClubById, uploadClubPost } from "../controllers/clubController.js";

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
router.post(
  "/:id/posts",
  verifyToken,
  verifyRole("Club Admin"),
  uploadClubPost
);

export default router;