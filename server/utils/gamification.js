import Membership from "../models/Membership.js";
import XpLog from "../models/XpLog.js";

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

/**
 * Awards per-club XP on the user's Membership document for that club.
 * Prevents duplicate XP per (userId, clubId, action, referenceId).
 */
export const awardXP = async (userId, clubId, action, referenceId) => {
  const points = XP_RULES[action];
  if (!points) {
    throw new Error(`Invalid XP action: ${action}`);
  }
  if (!userId || !clubId) {
    return { skipped: true, reason: "userId and clubId are required for per-club XP" };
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

  const previousTier = membership.tier || calculateTier(membership.xp || 0);
  membership.xp = (membership.xp || 0) + points;
  membership.tier = calculateTier(membership.xp);
  await membership.save();

  return {
    pointsEarned: points,
    totalXp: membership.xp,
    tier: membership.tier,
    leveledUp: membership.tier !== previousTier,
    previousTier,
    clubId,
    action,
  };
};
