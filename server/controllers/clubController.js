import Club from "../models/ClubPage.js";
import User from "../models/User.js";
import Membership from "../models/Membership.js";
import ClubPost from "../models/ClubPost.js";
import getNextSequence from "../utils/generateId.js";
import {
  awardXP,
  calculateGlobalTier,
  getGlobalScoresByUserIds,
  syncUserGlobalXp,
} from "../utils/gamification.js";
import { recalculateClubGamification } from "../utils/clubGamification.js";
import {
  defineAbilityFor,
  toClubSubject,
  toClubCommentSubject,
  CLUB_ROLES,
} from "../rbac/ability.js";
import {
  createAndEmitNotification,
  notifyClubMembers,
  notifyRole,
} from "../utils/notify.js";
import {
  CLOUDINARY_FOLDERS,
  uploadImageValueToCloudinary,
  uploadMulterFileToCloudinary,
  deleteStoredAsset,
  deleteReplacedAsset,
} from "../utils/cloudinary.js";
import { hasValidAuthToken } from "../middleware/authMiddleware.js";
import mongoose from "mongoose";

/** GET: http://localhost:4000/api/clubs/my-clubs
 * Get clubs joined or managed by the logged-in user
 */
export const getMyJoinedClubs = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate("clubs");
    const userClubs = user?.clubs || [];

    const memberships = await Membership.find({ user_id: userId }).populate("club_id");
    const memberClubs = memberships.map((m) => m.club_id).filter(Boolean);

    const adminClubs = await Club.find({
      $or: [
        { createdBy: userId },
        ...(user?.user_id ? [{ clubadmin_id: user.user_id }] : []),
      ],
    });

    const clubMap = new Map();
    [...userClubs, ...memberClubs, ...adminClubs].forEach((club) => {
      if (club && club._id) {
        clubMap.set(club._id.toString(), club);
      }
    });

    return res.status(200).json({ success: true, data: Array.from(clubMap.values()) });
  } catch (error) {
    console.error("Error fetching joined clubs:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Resolve club by MongoDB _id or custom club_id (e.g., "CLB-0001")
const findClubByIdentifier = async (identifier) => {
  if (!identifier) return null;
  const query = mongoose.Types.ObjectId.isValid(identifier)
    ? { _id: identifier }
    : { club_id: identifier };
  return Club.findOne(query);
};

// Resolve post by MongoDB _id or custom post_id (e.g., "PST-0001") and verify club ownership
const findPostInClub = async (club, postIdentifier) => {
  if (!club || !postIdentifier) return null;
  const postQuery = mongoose.Types.ObjectId.isValid(postIdentifier)
    ? { _id: postIdentifier }
    : { post_id: postIdentifier };
  const post = await ClubPost.findOne(postQuery);
  if (!post || !club.club_post.some((id) => String(id) === String(post._id))) {
    return null;
  }
  return post;
};

// Evaluate CASL ability against a specific Club instance
const canOnClub = (reqOrUser, club, action = "update") => {
  if (!club) return false;
  const ability =
    reqOrUser?.ability ||
    defineAbilityFor(reqOrUser?.user || (reqOrUser?.role ? reqOrUser : null));
  return ability.can(action, toClubSubject(club));
};

const isClubOwnerOrAdmin = async (club, reqOrUserId) => {
  if (!club || !reqOrUserId) return false;
  if (typeof reqOrUserId === "object") {
    return canOnClub(reqOrUserId, club, "update");
  }
  const user = await User.findById(reqOrUserId).select("user_id role").lean();
  if (!user) return false;
  return defineAbilityFor({
    id: String(user._id),
    user_id: user.user_id,
    role: user.role,
  }).can("update", toClubSubject(club));
};

/** GET: http://localhost:4000/api/clubs/admins/search?q=bob&onlyAdmins=false
 * @headers: { "Authorization": "Bearer <uniAdminAccessToken>" }
 * Search members and admins so Uni Admin can change a club's single Club Admin.
 * Annotates candidates with any club they already manage (one club per Club Admin).
 */
export const searchClubAdminCandidates = async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const onlyAdmins = String(req.query.onlyAdmins || "").toLowerCase() === "true";

    const filter = onlyAdmins
      ? { role: "Club Admin" }
      : { role: { $ne: "Uni Admin" } };

    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { firstName: regex },
        { lastName: regex },
        { email: regex },
        { user_id: regex },
      ];
    }

    const users = await User.find(filter)
      .select("user_id firstName lastName email role academicYear profilePhoto createdAt")
      .sort({ role: 1, firstName: 1 })
      .limit(25)
      .lean();

    const userIds = users.map((u) => u.user_id).filter(Boolean);
    const mongoIds = users.map((u) => u._id).filter(Boolean);

    const managedClubs =
      userIds.length > 0 || mongoIds.length > 0
        ? await Club.find({
            $or: [
              ...(userIds.length > 0 ? [{ clubadmin_id: { $in: userIds } }] : []),
              ...(mongoIds.length > 0 ? [{ createdBy: { $in: mongoIds } }] : []),
            ],
          })
            .select("_id club_id club_name clubadmin_id createdBy")
            .lean()
        : [];

    const clubByAdminKey = new Map();
    for (const c of managedClubs) {
      if (c.clubadmin_id) {
        clubByAdminKey.set(c.clubadmin_id, {
          _id: c._id,
          club_id: c.club_id,
          club_name: c.club_name,
        });
      }
      if (c.createdBy) {
        clubByAdminKey.set(String(c.createdBy), {
          _id: c._id,
          club_id: c.club_id,
          club_name: c.club_name,
        });
      }
    }

    const enrichedUsers = users.map((u) => ({
      ...u,
      managedClub:
        clubByAdminKey.get(u.user_id) || clubByAdminKey.get(String(u._id)) || null,
    }));

    // Put Club Admin accounts first, then sort alphabetically
    enrichedUsers.sort((a, b) => {
      if (a.role === "Club Admin" && b.role !== "Club Admin") return -1;
      if (a.role !== "Club Admin" && b.role === "Club Admin") return 1;
      return String(a.firstName || "").localeCompare(String(b.firstName || ""));
    });

    res.status(200).json({
      success: true,
      data: enrichedUsers,
    });
  } catch (error) {
    console.error("Error searching club admin candidates:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/** PATCH: http://localhost:4000/api/clubs/:id/assign-admin
 * @headers: { "Authorization": "Bearer <uniAdminAccessToken>" }
 * @param: { "userId": "<userMongoId_or_user_id_or_email>" }
 * Enforces 1 Club Admin per club and prevents assigning a user who already manages another club.
 */
export const assignClubAdmin = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found",
      });
    }

    const identifier = req.body?.userId || req.body?.user_id || req.body?.email;
    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: "Target user ID or email is required",
      });
    }

    const userQuery = mongoose.Types.ObjectId.isValid(identifier)
      ? { _id: identifier }
      : { $or: [{ user_id: identifier }, { email: String(identifier).trim().toLowerCase() }] };

    const targetUser = await User.findOne(userQuery);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (targetUser.role === "Uni Admin") {
      return res.status(400).json({
        success: false,
        message: "University Admin cannot be assigned as a Club Admin",
      });
    }

    // Prevent assigning a user who already manages another club
    const existingManagedClub = await Club.findOne({
      _id: { $ne: club._id },
      $or: [
        ...(targetUser.user_id ? [{ clubadmin_id: targetUser.user_id }] : []),
        { createdBy: targetUser._id },
      ],
    })
      .select("_id club_id club_name")
      .lean();

    if (existingManagedClub) {
      return res.status(400).json({
        success: false,
        message: `${targetUser.firstName} ${targetUser.lastName} already manages ${existingManagedClub.club_name} and cannot be added as Club Admin to another club.`,
      });
    }

    const previousAdminCustomId = club.clubadmin_id;
    const previousCreatorId = club.createdBy;

    if (targetUser.role !== "Club Admin") {
      targetUser.role = "Club Admin";
    }
    if (!targetUser.clubs.some((cid) => String(cid) === String(club._id))) {
      targetUser.clubs.push(club._id);
    }
    await targetUser.save();

    club.clubadmin_id = targetUser.user_id;
    club.createdBy = targetUser._id;

    let membership = await Membership.findOne({
      user_id: targetUser._id,
      club_id: club._id,
    });

    if (!membership) {
      const membershipId = await getNextSequence("membership_id", "MEM");
      membership = await Membership.create({
        membership_id: membershipId,
        user_id: targetUser._id,
        club_id: club._id,
        club_role: "Member",
      });
      if (!club.membership.some((mid) => String(mid) === String(membership._id))) {
        club.membership.push(membership._id);
      }
    }

    await club.save();

    // Downgrade the replaced Club Admin if they no longer manage any other club
    let replacedAdminUserId = null;
    if (
      (previousAdminCustomId && previousAdminCustomId !== targetUser.user_id) ||
      (previousCreatorId && String(previousCreatorId) !== String(targetUser._id))
    ) {
      const prevQuery = [];
      if (previousAdminCustomId && previousAdminCustomId !== targetUser.user_id) {
        prevQuery.push({ user_id: previousAdminCustomId });
      }
      if (previousCreatorId && String(previousCreatorId) !== String(targetUser._id)) {
        prevQuery.push({ _id: previousCreatorId });
      }

      const prevAdminUser =
        prevQuery.length > 0 ? await User.findOne({ $or: prevQuery }) : null;

      if (prevAdminUser) {
        replacedAdminUserId = prevAdminUser._id;
        const stillManagesOther = await Club.exists({
          _id: { $ne: club._id },
          $or: [
            ...(prevAdminUser.user_id ? [{ clubadmin_id: prevAdminUser.user_id }] : []),
            { createdBy: prevAdminUser._id },
          ],
        });

        if (!stillManagesOther && prevAdminUser.role === "Club Admin") {
          prevAdminUser.role = "Club Member";
          await prevAdminUser.save();
        }

        await Membership.updateOne(
          { user_id: prevAdminUser._id, club_id: club._id },
          { $set: { club_role: "Member" } }
        );
      }
    }

    const clubGamification = await recalculateClubGamification(club._id);

    const populatedMembership = await Membership.findById(membership._id).populate(
      "user_id",
      "user_id firstName lastName email academicYear role xp tier profilePhoto createdAt"
    );

    res.status(200).json({
      success: true,
      message: `${targetUser.firstName} ${targetUser.lastName} is now the Club Admin for ${club.club_name}`,
      data: {
        clubadmin_id: club.clubadmin_id,
        createdBy: club.createdBy,
        replacedAdminUserId,
        adminUser: {
          _id: targetUser._id,
          user_id: targetUser.user_id,
          firstName: targetUser.firstName,
          lastName: targetUser.lastName,
          email: targetUser.email,
          role: targetUser.role,
          profilePhoto: targetUser.profilePhoto || "",
        },
        membership: populatedMembership,
        clubGamification,
      },
    });
  } catch (error) {
    console.error("Error assigning club admin:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/** POST: http://localhost:4000/api/clubs
 * @headers: { "Authorization": "Bearer <clubAdminAccessToken>" }
 * @param: {
  "club_name": "AI & Data Science Club",
  "category": "Technology",
  "description": "Student community exploring machine learning and data engineering.",
  "logo_path": "https://example.com/logos/ai-logo.png",
  "banner_path": "https://example.com/banners/ai-banner.jpg"
}
*/
export const createClub = async (req, res) => {
  try {
    const {
      club_name,
      category,
      description,
      logo_path,
      banner_path,
      clubadmin_id
    } = req.body || {};

    if (!club_name || !category) {
      return res.status(400).json({
        success: false,
        message: "Club name and category are required",
      });
    }

    const adminId = req.user.id;
    const creator = await User.findById(adminId).select("user_id");
    if (!creator && !clubadmin_id) {
      return res.status(404).json({
        success: false,
        message: "Authenticated user not found",
      });
    }

    const resolvedClubAdminId = clubadmin_id || creator.user_id;

    // Check whether the admin already has a club (match custom user_id or createdBy/ObjectId)
    const existingClub = await Club.findOne({
      $or: [
        ...(creator?.user_id ? [{ clubadmin_id: creator.user_id }] : []),
        { clubadmin_id: adminId },
        { createdBy: adminId },
      ],
    });

    if (existingClub) {
      return res.status(409).json({
        success: false,
        message: "You have already created a club.",
      });
    }

    const clubId = await getNextSequence("club_id", "CLB");
    const membershipId = await getNextSequence("membership_id", "MEM");

    const resolvedLogoPath = await uploadImageValueToCloudinary(
      logo_path,
      CLOUDINARY_FOLDERS.CLUB_LOGO
    );
    const resolvedBannerPath = await uploadImageValueToCloudinary(
      banner_path,
      CLOUDINARY_FOLDERS.CLUB_BANNER
    );

    const club = await Club.create({
      club_id: clubId,
      club_name,
      clubadmin_id: resolvedClubAdminId,
      category,
      description,
      logo_path: resolvedLogoPath,
      banner_path: resolvedBannerPath,
      createdBy: adminId,
      status: "pending",
    });

    // Automatically add the Club Admin as a member
    const membership = await Membership.create({
      membership_id: membershipId,
      user_id: adminId,
      club_id: club._id,
      club_role: "Member",
    });

    club.membership.push(membership._id);
    await club.save();

    notifyRole("Uni Admin", {
      senderId: adminId,
      clubId: club._id,
      type: "ADMIN_REQUEST",
      title: "New Club Approval Request",
      message: `"${club.club_name}" (${club.category}) was submitted for review.`,
      link: "/ClubadminRequest",
      referenceId: club._id,
    });

    return res.status(201).json({
      success: true,
      message: "Club created successfully and sent for approval.",
      data: club,
    });
  } catch (error) {
    console.error("Error creating club:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating club",
    });
  }
};

// Resubmit a rejected club
export const resubmitClub = async (req, res) => {
  try {
    const { clubId } = req.params;

    const { club_name, category, description, logo_path, banner_path } =
      req.body;

    // Validate required fields
    if (!club_name || !category) {
      return res.status(400).json({
        success: false,
        message: "Club name and category are required",
      });
    }

    // Find rejected club belonging to logged-in admin
    const club = await Club.findOne({
      _id: clubId,
      status: "rejected",
      $or: [
        { createdBy: req.user.id },
        ...(req.user.user_id ? [{ clubadmin_id: req.user.user_id }] : []),
        { clubadmin_id: req.user.id },
      ],
    });

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Rejected club not found or you are not authorized.",
      });
    }

    // Update club details and send for approval again
    const previousLogo = club.logo_path;
    const previousBanner = club.banner_path;
    const resolvedLogoPath = await uploadImageValueToCloudinary(
      logo_path,
      CLOUDINARY_FOLDERS.CLUB_LOGO
    );
    const resolvedBannerPath = await uploadImageValueToCloudinary(
      banner_path,
      CLOUDINARY_FOLDERS.CLUB_BANNER
    );

    club.club_name = club_name;
    club.category = category;
    club.description = description;
    club.logo_path = resolvedLogoPath;
    club.banner_path = resolvedBannerPath;
    club.status = "pending";
    club.rejectionFeedback = "";
    club.reviewedAt = null;

    await club.save();
    await Promise.all([
      deleteReplacedAsset(previousLogo, club.logo_path),
      deleteReplacedAsset(previousBanner, club.banner_path),
    ]);

    notifyRole("Uni Admin", {
      senderId: req.user.id,
      clubId: club._id,
      type: "ADMIN_REQUEST",
      title: "Club Resubmitted for Approval",
      message: `"${club.club_name}" was updated and resubmitted for review.`,
      link: "/ClubadminRequest",
      referenceId: club._id,
    });

    return res.status(200).json({
      success: true,
      message: "Club updated and resubmitted for approval successfully.",
      data: club,
    });
  } catch (error) {
    console.error("Error resubmitting club:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while resubmitting club",
    });
  }
};

// Get all approved & visible clubs for Explore Page
export const getExploreClubs = async (req, res) => {
  try {
    const clubs = await Club.find({
      status: "approved",
      isVisible: { $ne: false },
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: clubs.length,
      data: clubs,
    });
  } catch (error) {
    console.error("Error fetching explore clubs:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve clubs.",
    });
  }
};


/** GET: http://localhost:4000/api/clubs?category=Technology&search=robotics&page=1&limit=6
 * @param: Optional query params: status (default "approved"), category, search, sort ("newest" | "az"), page, limit
*/
export const getAllClubs = async (req, res) => {
  try {
    const {
      status = "approved",
      category,
      search,
      sort = "newest",
      page = 1,
      limit = 6
    } = req.query;

    const filter = {};
    if (status !== "all") {
      filter.status = status;
      if (status === "approved") {
        filter.isVisible = { $ne: false };
      }
    }

    if (category && category !== "All Categories") {
      filter.category = new RegExp(`^${category.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { club_name: regex },
        { description: regex },
        { category: regex },
        { club_id: regex }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 6));
    const skip = (pageNum - 1) * limitNum;

    const sortOption = sort === "az" ? { club_name: 1 } : { createdAt: -1 };

    const [clubs, total, categories] = await Promise.all([
      Club.find(filter)
        .select("club_id club_name category description logo_path banner_path status isVisible membership gamificationScore clubTier scoreBreakdown createdAt")
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Club.countDocuments(filter),
      Club.distinct(
        "category",
        status !== "all"
          ? status === "approved"
            ? { status, isVisible: { $ne: false } }
            : { status }
          : {}
      )
    ]);

    const refreshedStats = await Promise.all(
      clubs.map((c) => recalculateClubGamification(c._id))
    );

    const enrichedClubs = clubs.map((c, idx) => {
      const obj = c.toObject();
      if (refreshedStats[idx]) {
        obj.gamificationScore = refreshedStats[idx].gamificationScore;
        obj.clubTier = refreshedStats[idx].clubTier;
        obj.scoreBreakdown = refreshedStats[idx].scoreBreakdown;
      }
      return obj;
    });

    res.status(200).json({
      success: true,
      data: enrichedClubs,
      categories: categories.filter(Boolean).sort(),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      }
    });
  } catch (error) {
    console.error("Error fetching clubs:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


/** GET: http://localhost:4000/api/clubs/leaderboard
 * Returns approved clubs sorted by gamificationScore descending
 */
export const getClubLeaderboard = async (req, res) => {
  try {
    const clubs = await Club.find({
      status: "approved",
      isVisible: { $ne: false },
    })
      .select("club_id club_name category description logo_path banner_path isVisible createdBy clubadmin_id membership gamificationScore clubTier scoreBreakdown createdAt")
      .lean();

    const refreshedStats = await Promise.all(
      clubs.map((c) => recalculateClubGamification(c._id))
    );

    const clubRankCounts = {
      bronze: 0,
      silver: 0,
      gold: 0,
      legend: 0,
      total: 0,
    };

    const leaderboard = clubs
      .map((c, idx) => {
        const tier = refreshedStats[idx]?.clubTier ?? c.clubTier ?? "Bronze Club";
        if (tier === "Legend Club") clubRankCounts.legend += 1;
        else if (tier === "Gold Club") clubRankCounts.gold += 1;
        else if (tier === "Silver Club") clubRankCounts.silver += 1;
        else clubRankCounts.bronze += 1;
        clubRankCounts.total += 1;

        return {
          ...c,
          gamificationScore: refreshedStats[idx]?.gamificationScore ?? c.gamificationScore ?? 0,
          clubTier: tier,
          scoreBreakdown: refreshedStats[idx]?.scoreBreakdown ?? c.scoreBreakdown ?? {},
        };
      })
      .sort(
        (a, b) =>
          (b.gamificationScore || 0) - (a.gamificationScore || 0) ||
          String(a.club_name || "").localeCompare(String(b.club_name || ""))
      );

    res.status(200).json({
      success: true,
      data: leaderboard,
      clubRankStats: clubRankCounts
    });
  } catch (error) {
    console.error("Error fetching club leaderboard:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


/** GET: http://localhost:4000/api/clubs/CLB-0001
 * @param: URL param :id accepts MongoDB _id or custom club_id (e.g., "CLB-0001")
*/
export const getClubById = async (req, res) => {
  try {
    const { id } = req.params;

    // Supports finding by MongoDB _id OR your custom club_id (e.g., "CLB-0001")
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { club_id: id };

    const club = await Club.findOne(query)
      .populate("createdBy", "user_id firstName lastName email profilePhoto")
      .populate({
        path: "membership",
        populate: {
          path: "user_id",
          select: "user_id firstName lastName email academicYear xp tier profilePhoto createdAt"
        }
      })
      .populate("event")
      .populate("announcement")
      .populate({
        path: "club_post",
        populate: [
          { path: "comments.user_id", select: "user_id firstName lastName profilePhoto" },
          { path: "reactions.user_id", select: "user_id firstName lastName profilePhoto" }
        ]
      });

    if (!club) {
      return res.status(404).json({ message: "Club not found" });
    }

    const clubStats = await recalculateClubGamification(club._id);
    const clubData = club.toObject();
    if (clubStats) {
      clubData.gamificationScore = clubStats.gamificationScore;
      clubData.clubTier = clubStats.clubTier;
      clubData.scoreBreakdown = clubStats.scoreBreakdown;
    }

    // Guests only receive public club info, announcements, and upcoming events (no PII/posts/members)
    if (!hasValidAuthToken(req)) {
      if (clubData.status !== "approved" || clubData.isVisible === false) {
        return res.status(404).json({ message: "Club not found" });
      }
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const upcomingEvents = (clubData.event || [])
        .filter((ev) => {
          if (!ev || String(ev.status || "").toLowerCase() === "completed") {
            return false;
          }
          if (!ev.date) return true;
          return new Date(ev.date) >= startOfToday;
        })
        .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0))
        .map((ev) => ({
          _id: ev._id,
          event_id: ev.event_id,
          club_id: ev.club_id,
          title: ev.title,
          date: ev.date,
          location: ev.location,
          poster_path: ev.poster_path,
          capacity: ev.capacity,
          participantCount: Array.isArray(ev.participants) ? ev.participants.length : 0,
          participants: [],
          status: ev.status,
          type: ev.type,
        }));

      const publicAnnouncements = (clubData.announcement || [])
        .filter(Boolean)
        .map((a) => ({
          _id: a._id,
          title: a.title,
          content: a.content,
          message: a.message,
          description: a.description,
          category: a.category,
          priority: a.priority,
          publishedAt: a.publishedAt,
          createdAt: a.createdAt,
        }));

      return res.status(200).json({
        _id: clubData._id,
        club_id: clubData.club_id,
        club_name: clubData.club_name,
        category: clubData.category,
        description: clubData.description,
        logo_path: clubData.logo_path,
        banner_path: clubData.banner_path,
        status: clubData.status,
        isVisible: clubData.isVisible,
        gamificationScore: clubData.gamificationScore,
        clubTier: clubData.clubTier,
        scoreBreakdown: clubData.scoreBreakdown,
        section_order: ["announcements", "events"],
        memberCount: Array.isArray(clubData.membership) ? clubData.membership.length : 0,
        membership: [],
        club_post: [],
        announcement: publicAnnouncements,
        event: upcomingEvents,
      });
    }

    const memberUserIds = (clubData.membership || [])
      .map((m) => m.user_id?._id)
      .filter(Boolean);
    const globalScores = await getGlobalScoresByUserIds(memberUserIds);

    clubData.membership = (clubData.membership || []).map((m) => {
      if (m.user_id && typeof m.user_id === "object") {
        const summedXp = globalScores.get(String(m.user_id._id));
        const resolvedGlobalXp =
          summedXp !== undefined ? summedXp : Math.max(0, Number(m.user_id.xp) || 0);
        m.user_id.xp = resolvedGlobalXp;
        m.user_id.tier = calculateGlobalTier(resolvedGlobalXp);
      }
      return m;
    });

    res.status(200).json(clubData);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};




/** POST: http://localhost:4000/api/clubs/CLB-0001/posts
 * @headers: { "Authorization": "Bearer <clubOwnerAdminAccessToken>" }
 * @param: {
  "post_title": "Robotics Workshop Highlights",
  "description": "Thank you to everyone who joined our embedded systems and Arduino workshop!",
  "post_image": "https://example.com/posts/robotics-workshop.jpg"
}
*/
export const uploadClubPost = async (req, res) => {
  try {
    const body = req.body || {};
    const clubIdentifier = req.params.id || req.params.clubId || body.club_id;
    const { post_title, description, post_image, publish_date, commentsEnabled } = body;
    const imagePath = req.file
      ? await uploadMulterFileToCloudinary(req.file, CLOUDINARY_FOLDERS.CLUB_POST)
      : await uploadImageValueToCloudinary(post_image, CLOUDINARY_FOLDERS.CLUB_POST);

    // 1. Validate required fields
    if (!clubIdentifier) {
      return res.status(400).json({
        success: false,
        message: "Club ID is required"
      });
    }

    if (!post_title || !post_title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post title is required"
      });
    }

    // 2. Find the club by MongoDB _id or custom club_id
    const club = await findClubByIdentifier(clubIdentifier);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (!canOnClub(req, club, "uploadPost")) {
      return res.status(403).json({
        success: false,
        message: "Access denied: only the club admin, secretary, or treasure can upload posts"
      });
    }

    // 3. Generate custom post ID and create ClubPost
    const postId = await getNextSequence("post_id", "PST");

    const newPost = await ClubPost.create({
      post_id: postId,
      post_title: post_title.trim(),
      description,
      post_image: imagePath,
      commentsEnabled: commentsEnabled !== undefined ? Boolean(commentsEnabled) : true,
      ...(publish_date && { publish_date })
    });

    // 4. Link post to the club's club_post array
    club.club_post.push(newPost._id);
    await club.save();

    const clubGamification = await recalculateClubGamification(club._id);

    notifyClubMembers(club._id, {
      senderId: req.user?.id,
      type: "CLUB_POST",
      title: `New Post in ${club.club_name}`,
      message: newPost.post_title,
      link: `/club/${club.club_id || club._id}`,
      referenceId: newPost._id,
    });

    // 5. Send response
    res.status(201).json({
      success: true,
      message: "Club post uploaded successfully",
      data: newPost,
      clubGamification
    });
  } catch (error) {
    console.error("Error uploading club post:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


/** PUT: http://localhost:4000/api/clubs/CLB-0001/posts/PST-0001
 * @headers: { "Authorization": "Bearer <clubOwnerAdminAccessToken>" }
 * @param: {
  "post_title": "Robotics Workshop Highlights (Updated)",
  "description": "Updated summary with photos and slides from the Arduino workshop.",
  "post_image": "https://example.com/posts/robotics-workshop-updated.jpg"
}
*/
export const updateClubPost = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (!canOnClub(req, club, "managePosts")) {
      return res.status(403).json({
        success: false,
        message: "Access denied: only the club owner or club admin can edit posts"
      });
    }

    const post = await findPostInClub(club, req.params.postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Club post not found for this club"
      });
    }

    const body = req.body || {};
    const { post_title, description, post_image, publish_date, commentsEnabled } = body;

    if (post_title !== undefined) {
      if (!post_title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Post title cannot be empty"
        });
      }
      post.post_title = post_title.trim();
    }

    if (description !== undefined) {
      post.description = description;
    }

    const previousPostImage = post.post_image;
    const imageWasUpdated = Boolean(req.file || post_image !== undefined);

    if (req.file) {
      post.post_image = await uploadMulterFileToCloudinary(
        req.file,
        CLOUDINARY_FOLDERS.CLUB_POST
      );
    } else if (post_image !== undefined) {
      post.post_image = await uploadImageValueToCloudinary(
        post_image,
        CLOUDINARY_FOLDERS.CLUB_POST
      );
    }

    if (publish_date !== undefined) {
      post.publish_date = publish_date;
    }

    if (commentsEnabled !== undefined) {
      post.commentsEnabled = Boolean(commentsEnabled);
    }

    const updatedPost = await post.save();
    if (imageWasUpdated) {
      await deleteReplacedAsset(previousPostImage, updatedPost.post_image);
    }
    await updatedPost.populate([
      { path: "comments.user_id", select: "user_id firstName lastName profilePhoto" },
      { path: "reactions.user_id", select: "user_id firstName lastName profilePhoto" }
    ]);

    res.status(200).json({
      success: true,
      message: "Club post updated successfully",
      data: updatedPost
    });
  } catch (error) {
    console.error("Error updating club post:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


/** DELETE: http://localhost:4000/api/clubs/CLB-0001/posts/PST-0001
 * @headers: { "Authorization": "Bearer <clubOwnerAdminAccessToken>" }
 * @param: URL params :id (club_id or _id) and :postId (post_id or _id)
*/
export const deleteClubPost = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (!canOnClub(req, club, "managePosts")) {
      return res.status(403).json({
        success: false,
        message: "Access denied: only the club owner or club admin can delete posts"
      });
    }

    const post = await findPostInClub(club, req.params.postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Club post not found for this club"
      });
    }

    await Promise.all([
      ClubPost.deleteOne({ _id: post._id }),
      Club.updateOne({ _id: club._id }, { $pull: { club_post: post._id } })
    ]);
    await deleteStoredAsset(post.post_image);

    const clubGamification = await recalculateClubGamification(club._id);

    res.status(200).json({
      success: true,
      message: "Club post deleted successfully",
      clubGamification
    });
  } catch (error) {
    console.error("Error deleting club post:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


// Shared helper to update a club image field (banner_path or logo_path)
const updateClubMediaField = async (req, res, { schemaField, bodyKeys, label }) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (!canOnClub(req, club, "update")) {
      return res.status(403).json({
        success: false,
        message: `Access denied: only the club owner or club admin can update the ${label.toLowerCase()}`
      });
    }

    const body = req.body || {};
    const targetFolder =
      schemaField === "banner_path"
        ? CLOUDINARY_FOLDERS.CLUB_BANNER
        : CLOUDINARY_FOLDERS.CLUB_LOGO;
    const mediaPath = req.file
      ? await uploadMulterFileToCloudinary(req.file, targetFolder)
      : bodyKeys.map((key) => body[key]).find((val) => val !== undefined);

    if (!mediaPath || !String(mediaPath).trim()) {
      return res.status(400).json({
        success: false,
        message: `${label} image URL or file is required`
      });
    }

    const previousMediaUrl = club[schemaField];
    club[schemaField] = req.file
      ? mediaPath
      : await uploadImageValueToCloudinary(String(mediaPath).trim(), targetFolder);
    const updatedClub = await club.save();
    await deleteReplacedAsset(previousMediaUrl, updatedClub[schemaField]);

    res.status(200).json({
      success: true,
      message: `Club ${label.toLowerCase()} updated successfully`,
      [schemaField]: updatedClub[schemaField],
      data: updatedClub
    });
  } catch (error) {
    console.error(`Error updating club ${label.toLowerCase()}:`, error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


/** PUT: http://localhost:4000/api/clubs/CLB-0001/banner
 * @headers: { "Authorization": "Bearer <clubOwnerAdminAccessToken>" }
 * @param: {
  "banner": "https://example.com/banners/robotics-banner.jpg"
}
*/
export const updateClubBanner = (req, res) =>
  updateClubMediaField(req, res, {
    schemaField: "banner_path",
    bodyKeys: ["banner_path", "banner"],
    label: "Banner"
  });


/** PUT: http://localhost:4000/api/clubs/CLB-0001/logo
 * @headers: { "Authorization": "Bearer <clubOwnerAdminAccessToken>" }
 * @param: {
  "logo": "https://example.com/logos/robotics-logo.png"
}
*/
export const updateClubLogo = (req, res) =>
  updateClubMediaField(req, res, {
    schemaField: "logo_path",
    bodyKeys: ["logo_path", "logo"],
    label: "Logo"
  });


/** PUT: http://localhost:4000/api/clubs/CLB-0001
 * @headers: { "Authorization": "Bearer <clubOwnerAdminAccessToken>" }
 * @param: {
  "club_name": "Robotics Society",
  "category": "Technology",
  "description": "Updated club description",
  "logo_path": "https://example.com/logos/robotics-logo.png",
  "banner_path": "https://example.com/banners/robotics-banner.jpg"
}
*/
export const updateClub = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (!canOnClub(req, club, "update")) {
      return res.status(403).json({
        success: false,
        message: "Access denied: only the club owner or club admin can update club details"
      });
    }

    const { club_name, category, description, logo_path, banner_path, section_order } = req.body || {};

    if (club_name !== undefined) {
      if (!String(club_name).trim()) {
        return res.status(400).json({
          success: false,
          message: "Club name cannot be empty"
        });
      }
      club.club_name = String(club_name).trim();
    }

    if (category !== undefined) {
      if (!String(category).trim()) {
        return res.status(400).json({
          success: false,
          message: "Category cannot be empty"
        });
      }
      club.category = String(category).trim();
    }

    const previousLogo = club.logo_path;
    const previousBanner = club.banner_path;
    if (description !== undefined) club.description = String(description);
    if (logo_path !== undefined) {
      club.logo_path = await uploadImageValueToCloudinary(
        String(logo_path).trim(),
        CLOUDINARY_FOLDERS.CLUB_LOGO
      );
    }
    if (banner_path !== undefined) {
      club.banner_path = await uploadImageValueToCloudinary(
        String(banner_path).trim(),
        CLOUDINARY_FOLDERS.CLUB_BANNER
      );
    }

    if (section_order !== undefined) {
      if (!Array.isArray(section_order)) {
        return res.status(400).json({
          success: false,
          message: "section_order must be an array"
        });
      }
      const validKeys = ["announcements", "events", "activities", "members"];
      const normalized = [...new Set(section_order.filter((key) => validKeys.includes(key)))];
      validKeys.forEach((key) => {
        if (!normalized.includes(key)) normalized.push(key);
      });
      club.section_order = normalized;
    }

    const updatedClub = await club.save();
    await Promise.all([
      logo_path !== undefined ? deleteReplacedAsset(previousLogo, updatedClub.logo_path) : Promise.resolve(),
      banner_path !== undefined ? deleteReplacedAsset(previousBanner, updatedClub.banner_path) : Promise.resolve(),
    ]);

    res.status(200).json({
      success: true,
      message: "Club details updated successfully",
      data: updatedClub
    });
  } catch (error) {
    console.error("Error updating club:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


const findMembershipInClub = async (club, membershipIdentifier) => {
  if (!club || !membershipIdentifier) return null;
  const memberQuery = mongoose.Types.ObjectId.isValid(membershipIdentifier)
    ? { _id: membershipIdentifier }
    : { membership_id: membershipIdentifier };
  const membership = await Membership.findOne(memberQuery);
  if (!membership || String(membership.club_id) !== String(club._id)) {
    return null;
  }
  return membership;
};


/** PATCH: http://localhost:4000/api/clubs/CLB-0001/members/MEM-0001/role
 * @headers: { "Authorization": "Bearer <clubOwnerAdminAccessToken>" }
 * @param: {
  "club_role": "Secretary"
}
*/
export const updateClubMemberRole = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (!canOnClub(req, club, "manageMembers")) {
      return res.status(403).json({
        success: false,
        message: "Access denied: only the club owner or club admin can promote members"
      });
    }

    const { club_role } = req.body || {};
    if (!CLUB_ROLES.includes(club_role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid club role. Allowed roles: ${CLUB_ROLES.join(", ")}`
      });
    }

    const membership = await findMembershipInClub(club, req.params.membershipId);
    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "Member not found in this club"
      });
    }

    membership.club_role = club_role;
    await membership.save();
    await membership.populate("user_id", "user_id firstName lastName email academicYear xp tier profilePhoto createdAt");

    const targetMemberId = membership.user_id?._id || membership.user_id;
    if (targetMemberId && String(targetMemberId) !== String(req.user?.id)) {
      createAndEmitNotification({
        recipientId: targetMemberId,
        senderId: req.user?.id,
        clubId: club._id,
        type: "PROMOTION",
        title: `Role Updated in ${club.club_name}`,
        message: `Your role in "${club.club_name}" is now ${club_role}.`,
        link: `/club/${club.club_id || club._id}`,
        referenceId: club._id,
      }).catch((err) => console.error("Role promotion notify error:", err));
    }

    res.status(200).json({
      success: true,
      message: `Member role updated to ${club_role}`,
      data: membership
    });
  } catch (error) {
    console.error("Error updating member role:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


/** DELETE: http://localhost:4000/api/clubs/CLB-0001/members/MEM-0001
 * @headers: { "Authorization": "Bearer <clubOwnerAdminAccessToken>" }
 * @param: URL params :id (club_id or _id) and :membershipId (membership_id or _id)
*/
export const removeClubMember = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (!canOnClub(req, club, "manageMembers")) {
      return res.status(403).json({
        success: false,
        message: "Access denied: only the club owner or club admin can remove members"
      });
    }

    const membership = await findMembershipInClub(club, req.params.membershipId);
    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "Member not found in this club"
      });
    }

    if (String(membership.user_id) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: "You cannot remove yourself from the club"
      });
    }

    await Promise.all([
      Membership.deleteOne({ _id: membership._id }),
      Club.updateOne({ _id: club._id }, { $pull: { membership: membership._id } }),
      User.updateOne({ _id: membership.user_id }, { $pull: { clubs: club._id } })
    ]);

    await syncUserGlobalXp(membership.user_id);
    const clubGamification = await recalculateClubGamification(club._id);

    res.status(200).json({
      success: true,
      message: "Member removed from club successfully",
      clubGamification
    });
  } catch (error) {
    console.error("Error removing club member:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


/** POST: http://localhost:4000/api/clubs/CLB-0001/join
 * @headers: { "Authorization": "Bearer <memberAccessToken>" }
 * @param: URL param :id accepts MongoDB _id or custom club_id (e.g., "CLB-0001")
*/
export const joinClub = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (club.status !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Only approved clubs can be joined"
      });
    }

    if (!canOnClub(req, club, "join")) {
      return res.status(403).json({
        success: false,
        message: "Club owners/admins and University Admins cannot join this club as a member"
      });
    }

    const existingMembership = await Membership.findOne({
      user_id: req.user.id,
      club_id: club._id
    });

    if (existingMembership) {
      return res.status(400).json({
        success: false,
        message: "You are already a member of this club"
      });
    }

    const membershipId = await getNextSequence("membership_id", "MEM");

    const newMembership = await Membership.create({
      membership_id: membershipId,
      user_id: req.user.id,
      club_id: club._id,
      club_role: "Member"
    });

    await Promise.all([
      Club.updateOne(
        { _id: club._id },
        { $addToSet: { membership: newMembership._id } }
      ),
      User.updateOne(
        { _id: req.user.id },
        { $addToSet: { clubs: club._id } }
      )
    ]);

    const reward = await awardXP(req.user.id, club._id, "JOIN_CLUB", club._id);
    const clubGamification =
      reward?.clubGamification || (await recalculateClubGamification(club._id));

    const updatedMembership = await Membership.findById(newMembership._id).populate(
      "user_id",
      "user_id firstName lastName email academicYear xp tier profilePhoto createdAt"
    );

    if (club.createdBy && String(club.createdBy) !== String(req.user.id)) {
      const joinerName = [
        updatedMembership?.user_id?.firstName,
        updatedMembership?.user_id?.lastName,
      ]
        .filter(Boolean)
        .join(" ") || "A new student";

      createAndEmitNotification({
        recipientId: club.createdBy,
        senderId: req.user.id,
        clubId: club._id,
        type: "CLUB_JOIN",
        title: `New Member in ${club.club_name}`,
        message: `${joinerName} joined your club.`,
        link: `/club/${club.club_id || club._id}`,
        referenceId: club._id,
      }).catch((err) => console.error("Join club notify error:", err));
    }

    res.status(201).json({
      success: true,
      message: `Successfully joined ${club.club_name}!`,
      data: updatedMembership,
      reward,
      clubGamification
    });
  } catch (error) {
    console.error("Error joining club:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


/** DELETE: http://localhost:4000/api/clubs/CLB-0001/leave
 * @headers: { "Authorization": "Bearer <memberAccessToken>" }
 * @param: URL param :id accepts MongoDB _id or custom club_id (e.g., "CLB-0001")
*/
export const leaveClub = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    if (!canOnClub(req, club, "leave")) {
      return res.status(400).json({
        success: false,
        message: "Club owner or club admin cannot leave the club"
      });
    }

    const membership = await Membership.findOneAndDelete({
      user_id: req.user.id,
      club_id: club._id
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "You are not a member of this club"
      });
    }

    await Promise.all([
      Club.updateOne(
        { _id: club._id },
        { $pull: { membership: membership._id } }
      ),
      User.updateOne(
        { _id: req.user.id },
        { $pull: { clubs: club._id } }
      )
    ]);

    await syncUserGlobalXp(req.user.id);
    const clubGamification = await recalculateClubGamification(club._id);

    res.status(200).json({
      success: true,
      message: `You have left ${club.club_name}`,
      membershipId: membership._id,
      clubGamification
    });
  } catch (error) {
    console.error("Error leaving club:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


const VALID_REACTIONS = ["like", "love", "celebrate", "funny", "sad"];

const isClubMemberOrAdmin = async (club, req) => {
  if (!club || !req?.user?.id) return false;
  if (canOnClub(req, club, "update")) return true;
  const exists = await Membership.exists({ user_id: req.user.id, club_id: club._id });
  return Boolean(exists);
};

const populatePostEngagement = (post) =>
  post.populate([
    { path: "comments.user_id", select: "user_id firstName lastName profilePhoto" },
    { path: "reactions.user_id", select: "user_id firstName lastName profilePhoto" }
  ]);


/** POST: http://localhost:4000/api/clubs/CLB-0001/posts/PST-0001/react
 * @headers: { "Authorization": "Bearer <memberAccessToken>" }
 * @param: { "type": "like" } // "like" | "love" | "celebrate" | "funny" | "sad"
*/
export const reactToClubPost = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({ success: false, message: "Club not found" });
    }

    if (!(await isClubMemberOrAdmin(club, req))) {
      return res.status(403).json({
        success: false,
        message: "Join the club to react to posts"
      });
    }

    const post = await findPostInClub(club, req.params.postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Club post not found for this club"
      });
    }

    const reactionType = req.body?.type || "like";
    if (!VALID_REACTIONS.includes(reactionType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid reaction type. Allowed: ${VALID_REACTIONS.join(", ")}`
      });
    }

    const existingIdx = post.reactions.findIndex(
      (r) => String(r.user_id) === String(req.user.id)
    );

    let actionLabel = "added";
    if (existingIdx !== -1) {
      if (post.reactions[existingIdx].type === reactionType) {
        post.reactions.splice(existingIdx, 1);
        actionLabel = "removed";
      } else {
        post.reactions[existingIdx].type = reactionType;
        actionLabel = "updated";
      }
    } else {
      post.reactions.push({ user_id: req.user.id, type: reactionType });
    }

    await post.save();
    await populatePostEngagement(post);

    res.status(200).json({
      success: true,
      message: `Reaction ${actionLabel}`,
      data: post
    });
  } catch (error) {
    console.error("Error reacting to club post:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};


/** POST: http://localhost:4000/api/clubs/CLB-0001/posts/PST-0001/comments
 * @headers: { "Authorization": "Bearer <memberAccessToken>" }
 * @param: { "text": "Great workshop!" }
*/
export const commentOnClubPost = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({ success: false, message: "Club not found" });
    }

    if (!(await isClubMemberOrAdmin(club, req))) {
      return res.status(403).json({
        success: false,
        message: "Join the club to comment on posts"
      });
    }

    const post = await findPostInClub(club, req.params.postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Club post not found for this club"
      });
    }

    if (post.commentsEnabled === false) {
      return res.status(403).json({
        success: false,
        message: "Comments are turned off for this post"
      });
    }

    const text = req.body?.text;
    if (!text || !String(text).trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment text is required"
      });
    }

    post.comments.push({
      user_id: req.user.id,
      text: String(text).trim()
    });

    await post.save();
    await populatePostEngagement(post);

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      data: post
    });
  } catch (error) {
    console.error("Error commenting on club post:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};


/** DELETE: http://localhost:4000/api/clubs/CLB-0001/posts/PST-0001/comments/:commentId
 * @headers: { "Authorization": "Bearer <memberOrAdminAccessToken>" }
*/
export const deleteClubPostComment = async (req, res) => {
  try {
    const club = await findClubByIdentifier(req.params.id);
    if (!club) {
      return res.status(404).json({ success: false, message: "Club not found" });
    }

    const post = await findPostInClub(club, req.params.postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Club post not found for this club"
      });
    }

    const comment = post.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: "Comment not found" });
    }

    const ability = req.ability || defineAbilityFor(req.user);
    if (!ability.can("delete", toClubCommentSubject(comment, club))) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this comment"
      });
    }

    comment.deleteOne();
    await post.save();
    await populatePostEngagement(post);

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
      data: post
    });
  } catch (error) {
    console.error("Error deleting comment:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};


