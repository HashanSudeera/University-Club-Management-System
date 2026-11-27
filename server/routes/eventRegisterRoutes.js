import express from "express";
import { registerForEvent } from "../controllers/eventRegisterController.js";
import { verifyToken, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.post("/register", verifyToken, authorize("register", "Event"), registerForEvent);

export default router;
