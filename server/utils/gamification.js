import User from "../models/User.js";
import Membership from "../models/Membership.js";
import XpLog from "../models/XpLog.js";
import { recalculateClubGamification } from "./clubGamification.js";

export const XP_RULES = {
  JOIN_CLUB: 20,
  EARLY_RSVP: 10,
  EVENT_ATTENDED: 50,
  EVENT_FEEDBACK: 15,
  VOLUNTEER: 100,
};

export const calculateTier = (xp = 0) => {
  if (xp >= 500) return "Gold";
  if (xp >= 200) return "Silver";
  return "Bronze";
};

export const calculateGlobalTier = (xp = 0) => {
  if (xp >= 650) return "Gold";
  if (xp >= 350) return "Silver";
  return "Bronze";
};

/**
 * Recomputes a user's global XP as the total sum of all their per-club Membership XP scores
 * and syncs User.xp & User.tier in MongoDB using global thresholds (350 Silver, 650 Gold).
 */
export const syncUserGlobalXp = async (userId) => {
  if (!userId) return null;

  const [user, memberships] = await Promise.all([
    User.findById(userId),
    Membership.find({ user_id: userId }).select("xp").lean(),
  ]);

  if (!user) return null;

  const summedClubXp = memberships.reduce(
    (sum, m) => sum + Math.max(0, Number(m.xp) || 0),
    0
  );
  const previousGlobalTier = user.tier || calculateGlobalTier(user.xp || 0);
  const nextGlobalXp = summedClubXp;
  const nextGlobalTier = calculateGlobalTier(nextGlobalXp);

  if (user.xp !== nextGlobalXp || user.tier !== nextGlobalTier) {
    user.xp = nextGlobalXp;
    user.tier = nextGlobalTier;
    await user.save();
  }

  return {
    globalXp: nextGlobalXp,
    globalTier: nextGlobalTier,
    previousGlobalTier,
    globalLeveledUp: nextGlobalTier !== previousGlobalTier,
  };
};

/**
 * Awards per-club XP on the Membership document AND updates the member's global XP/tier
 * (total across all joined clubs).
 */
export const awardXP = async (userId, clubId, action, referenceId) => {
  const points = XP_RULES[action];
  if (!points) {
    throw new Error(`Invalid XP action: ${action}`);
  }
  if (!userId || !clubId) {
    return { skipped: true, reason: "userId and clubId are required for club XP" };
  }

  const membership = await Membership.findOne({ user_id: userId, club_id: clubId });
  if (!membership) {
    return { skipped: true, reason: "User is not a member of this club" };
  }

  const targetReferenceId = referenceId || clubId;

  try {
    await XpLog.create({
      userId,
      clubId,
      action,
      points,
      referenceId: targetReferenceId,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return { alreadyAwarded: true };
    }
    throw error;
  }

  const previousClubTier = membership.tier || calculateTier(membership.xp || 0);
  membership.xp = (membership.xp || 0) + points;
  membership.tier = calculateTier(membership.xp);
  await membership.save();

  const globalSync = await syncUserGlobalXp(userId);
  const clubGamification = await recalculateClubGamification(clubId);

  return {
    pointsEarned: points,
    clubXp: membership.xp,
    clubTier: membership.tier,
    clubLeveledUp: membership.tier !== previousClubTier,
    totalXp: globalSync?.globalXp ?? membership.xp,
    tier: globalSync?.globalTier ?? membership.tier,
    leveledUp: Boolean(globalSync?.globalLeveledUp),
    previousTier: globalSync?.previousGlobalTier ?? previousClubTier,
    clubId,
    action,
    clubGamification,
  };
};

/**
 * Computes global XP totals for a batch of userIds by summing their Membership XP scores.
 */
export const getGlobalScoresByUserIds = async (userIds = []) => {
  if (!Array.isArray(userIds) || userIds.length === 0) return new Map();

  const rows = await Membership.aggregate([
    { $match: { user_id: { $in: userIds } } },
    { $group: { _id: "$user_id", totalClubXp: { $sum: { $ifNull: ["$xp", 0] } } } },
  ]);

  return new Map(
    rows.map((row) => [String(row._id), Math.max(0, Number(row.totalClubXp) || 0)])
  );
};

/**
 * Returns global member tier counts (Bronze, Silver, Gold) based on each member's
 * summed club scores (with User.xp fallback).
 */
export const getGlobalRankStats = async () => {
  const [users, membershipTotals] = await Promise.all([
    User.find({ role: { $ne: "Uni Admin" } }).select("_id xp tier").lean(),
    Membership.aggregate([
      { $group: { _id: "$user_id", totalClubXp: { $sum: { $ifNull: ["$xp", 0] } } } },
    ]),
  ]);

  const clubXpByUser = new Map(
    membershipTotals.map((row) => [String(row._id), Math.max(0, Number(row.totalClubXp) || 0)])
  );

  const counts = { Bronze: 0, Silver: 0, Gold: 0 };

  for (const u of users) {
    const summedClubXp = clubXpByUser.get(String(u._id));
    const globalXp =
      summedClubXp !== undefined
        ? summedClubXp
        : Math.max(0, Number(u.xp) || 0);
    const resolvedTier = calculateGlobalTier(globalXp);
    counts[resolvedTier] = (counts[resolvedTier] || 0) + 1;
  }

  return {
    bronze: counts.Bronze,
    silver: counts.Silver,
    gold: counts.Gold,
    total: counts.Bronze + counts.Silver + counts.Gold,
  };
};

/**
 * Returns global member leaderboard sorted by combined club XP descending.
 */
export const getGlobalLeaderboard = async (limit = 25) => {
  const [users, membershipCounts] = await Promise.all([
    User.find({ role: { $ne: "Uni Admin" } })
      .select("user_id firstName lastName academicYear role xp tier clubs profilePhoto")
      .lean(),
    Membership.aggregate([
      {
        $group: {
          _id: "$user_id",
          totalClubXp: { $sum: { $ifNull: ["$xp", 0] } },
          clubCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const clubMap = new Map(
    membershipCounts.map((row) => [
      String(row._id),
      {
        totalClubXp: Math.max(0, Number(row.totalClubXp) || 0),
        clubCount: row.clubCount || 0,
      },
    ])
  );

  return users
    .map((u) => {
      const stats = clubMap.get(String(u._id));
      const xp =
        stats !== undefined
          ? stats.totalClubXp
          : Math.max(0, Number(u.xp) || 0);
      return {
        _id: u._id,
        user_id: u.user_id,
        firstName: u.firstName,
        lastName: u.lastName,
        academicYear: u.academicYear,
        profilePhoto: u.profilePhoto || "",
        clubCount: stats?.clubCount ?? (u.clubs?.length || 0),
        xp,
        tier: calculateGlobalTier(xp),
      };
    })
    .sort(
      (a, b) =>
        b.xp - a.xp || String(a.firstName || "").localeCompare(String(b.firstName || ""))
    )
    .slice(0, limit);
};
