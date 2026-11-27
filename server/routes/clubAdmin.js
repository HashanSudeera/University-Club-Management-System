import express from "express";
import { getAdminClub } from "../controllers/clubadminController.js";
import { verifyToken, verifyRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/my-clubs", verifyToken, verifyRole("Club Admin"), getAdminClub);

export default router;
