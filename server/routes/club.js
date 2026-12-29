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
import {
  createClub,
  getAllClubs,
  getMyJoinedClubs,
  getClubLeaderboard,
  searchClubAdminCandidates,
  assignClubAdmin,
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
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getAllClubs);
router.get("/my-clubs", verifyToken, getMyJoinedClubs);
router.get("/leaderboard", getClubLeaderboard);
router.get(
  "/admins/search",
  verifyToken,
  authorize("search", "ClubAdminAssignment", "Only University Admins can search club admin candidates"),
  searchClubAdminCandidates
);
router.post(
  "/",
  verifyToken,
  authorize("create", "Club"),
  createClub
);
router.get('/:id', getClubById);
router.patch(
  "/:id/assign-admin",
  verifyToken,
  authorize("assign", "ClubAdminAssignment", "Only University Admins can assign a Club Admin"),
  assignClubAdmin
);
router.post(
  "/:id/join",
  verifyToken,
  authorize("join", "Club", "Your role cannot enroll in clubs as a member"),
  joinClub
);
router.delete(
  "/:id/leave",
  verifyToken,
  authorize("leave", "Club", "Your role cannot leave a club as a member"),
  leaveClub
);
router.put(
  "/:id",
  verifyToken,
  authorize("update", "Club"),
  updateClub
);
router.put(
  "/:id/banner",
  verifyToken,
  authorize("update", "Club"),
  updateClubBanner
);
router.put(
  "/:id/logo",
  verifyToken,
  authorize("update", "Club"),
  updateClubLogo
);

router.patch(
  "/:id/members/:membershipId/role",
  verifyToken,
  authorize("manageMembers", "Club"),
  updateClubMemberRole
);
router.delete(
  "/:id/members/:membershipId",
  verifyToken,
  authorize("manageMembers", "Club"),
  removeClubMember
);

router.post(
  "/:id/posts",
  verifyToken,
  authorize("uploadPost", "Club"),
  uploadClubPost
);
router.put(
  "/:id/posts/:postId",
  verifyToken,
  authorize("managePosts", "Club"),
  updateClubPost
);
router.delete(
  "/:id/posts/:postId",
  verifyToken,
  authorize("managePosts", "Club"),
  deleteClubPost
);
router.post(
  "/:id/posts/:postId/react",
  verifyToken,
  authorize("react", "ClubPost"),
  reactToClubPost
);
router.post(
  "/:id/posts/:postId/comments",
  verifyToken,
  authorize("comment", "ClubPost"),
  commentOnClubPost
);
router.delete(
  "/:id/posts/:postId/comments/:commentId",
  verifyToken,
  deleteClubPostComment
);

export default router;
