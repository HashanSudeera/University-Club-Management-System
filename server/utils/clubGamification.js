import mongoose from "mongoose";
import Club from "../models/ClubPage.js";
import Event from "../models/Event.js";
import Announcement from "../models/Announcement.js";

export const CLUB_SCORE_RULES = {
  MEMBER: 10,
  EVENT: 50,
  ACTIVITY: 15,
  RANK_BONUS: {
    Bronze: 5,
    Silver: 20,
    Gold: 50,
  },
};

export const calculateClubTier = (score = 0) => {
  const safeScore = Math.max(0, Number(score) || 0);
  if (safeScore >= 1500) return "Legend Club";
  if (safeScore >= 800) return "Gold Club";
  if (safeScore >= 300) return "Silver Club";
  return "Bronze Club";
};

const isMemberOwnerOrAdmin = (club, membership) => {
  if (!club || !membership) return false;
  const userObj = typeof membership.user_id === "object" ? membership.user_id : null;
  const memberUserId = userObj?._id || membership.user_id;

  if (club.createdBy && memberUserId && String(memberUserId) === String(club.createdBy)) {
    return true;
  }
  if (club.clubadmin_id && userObj?.user_id && userObj.user_id === club.clubadmin_id) {
    return true;
  }
  return false;
};

/**
 * Recomputes a club's gamificationScore, clubTier, and scoreBreakdown
 * from members, hosted events, activities/announcements, and regular member rank bonuses.
 */
export const recalculateClubGamification = async (clubIdentifier) => {
  if (!clubIdentifier) return null;

  const query = mongoose.Types.ObjectId.isValid(clubIdentifier)
    ? { _id: clubIdentifier }
    : { club_id: clubIdentifier };

  const club = await Club.findOne(query).populate({
    path: "membership",
    populate: {
      path: "user_id",
      select: "user_id role xp tier",
    },
  });

  if (!club) return null;

  const memberships = Array.isArray(club.membership) ? club.membership : [];
  const linkedEventIds = Array.isArray(club.event) ? club.event : [];
  const linkedAnnouncementIds = Array.isArray(club.announcement) ? club.announcement : [];
  const linkedPostIds = Array.isArray(club.club_post) ? club.club_post : [];

  const [eventCount, announcementCount] = await Promise.all([
    Event.countDocuments({
      $or: [
        ...(linkedEventIds.length > 0 ? [{ _id: { $in: linkedEventIds } }] : []),
        ...(club.club_id ? [{ club_id: club.club_id }] : []),
      ],
    }),
    Announcement.countDocuments({
      $or: [
        ...(linkedAnnouncementIds.length > 0 ? [{ _id: { $in: linkedAnnouncementIds } }] : []),
        ...(club.club_id ? [{ club_id: club.club_id }] : []),
      ],
    }),
  ]);

  const memberCount = memberships.length;
  const activityCount = linkedPostIds.length + announcementCount;

  const memberPoints = memberCount * CLUB_SCORE_RULES.MEMBER;
  const eventPoints = eventCount * CLUB_SCORE_RULES.EVENT;
  const activityPoints = activityCount * CLUB_SCORE_RULES.ACTIVITY;

  let memberRankPoints = 0;
  let bronzeMembers = 0;
  let silverMembers = 0;
  let goldMembers = 0;

  for (const membership of memberships) {
    if (isMemberOwnerOrAdmin(club, membership)) {
      continue;
    }

    const rawXp = Math.max(0, Number(membership.xp) || 0);
    const resolvedTier =
      membership.tier && CLUB_SCORE_RULES.RANK_BONUS[membership.tier] !== undefined
        ? membership.tier
        : rawXp >= 500
          ? "Gold"
          : rawXp >= 200
            ? "Silver"
            : "Bronze";

    if (resolvedTier === "Gold") {
      goldMembers += 1;
      memberRankPoints += CLUB_SCORE_RULES.RANK_BONUS.Gold;
    } else if (resolvedTier === "Silver") {
      silverMembers += 1;
      memberRankPoints += CLUB_SCORE_RULES.RANK_BONUS.Silver;
    } else {
      bronzeMembers += 1;
      memberRankPoints += CLUB_SCORE_RULES.RANK_BONUS.Bronze;
    }
  }

  const gamificationScore = memberPoints + eventPoints + activityPoints + memberRankPoints;
  const clubTier = calculateClubTier(gamificationScore);
  const scoreBreakdown = {
    memberPoints,
    eventPoints,
    activityPoints,
    memberRankPoints,
    memberCount,
    eventCount,
    activityCount,
    bronzeMembers,
    silverMembers,
    goldMembers,
  };

  await Club.updateOne(
    { _id: club._id },
    {
      $set: {
        gamificationScore,
        clubTier,
        scoreBreakdown,
      },
    }
  );

  return {
    clubId: club._id,
    gamificationScore,
    clubTier,
    scoreBreakdown,
  };
};
