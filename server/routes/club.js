import express from "express";

import {
  createClub,
  getAllClubs,
  getClubLeaderboard,
  getClubById,
  updateClub,
  updateClubBanner,
  updateClubLogo,
  uploadClubPost,
  updateClubPost,
  deleteClubPost,
  reactToClubPost,
  commentOnClubPost,
  deleteClubPostComment,
  updateClubMemberRole,
  removeClubMember,
  joinClub,
  leaveClub
} from "../controllers/clubController.js";

import {
  verifyToken,
  verifyRole
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getAllClubs);
router.get("/leaderboard", getClubLeaderboard);
router.post(
  "/",
  verifyToken,
  verifyRole("Club Admin"),
  createClub
);
router.get('/:id', getClubById);
router.post("/:id/join", verifyToken, joinClub);
router.delete("/:id/leave", verifyToken, leaveClub);
router.put(
  "/:id",
  verifyToken,
  verifyRole("Club Admin"),
  updateClub
);
router.put(
  "/:id/banner",
  verifyToken,
  verifyRole("Club Admin"),
  updateClubBanner
);
router.put(
  "/:id/logo",
  verifyToken,
  verifyRole("Club Admin"),
  updateClubLogo
);

router.patch(
  "/:id/members/:membershipId/role",
  verifyToken,
  verifyRole("Club Admin"),
  updateClubMemberRole
);
router.delete(
  "/:id/members/:membershipId",
  verifyToken,
  verifyRole("Club Admin"),
  removeClubMember
);

router.post(
  "/:id/posts",
  verifyToken,
  verifyRole("Club Admin"),
  uploadClubPost
);
router.put(
  "/:id/posts/:postId",
  verifyToken,
  verifyRole("Club Admin"),
  updateClubPost
);
router.delete(
  "/:id/posts/:postId",
  verifyToken,
  verifyRole("Club Admin"),
  deleteClubPost
);
router.post("/:id/posts/:postId/react", verifyToken, reactToClubPost);
router.post("/:id/posts/:postId/comments", verifyToken, commentOnClubPost);
router.delete(
  "/:id/posts/:postId/comments/:commentId",
  verifyToken,
  deleteClubPostComment
);

export default router;
