import Notification from "../models/Notification.js";
import User from "../models/User.js";
import Membership from "../models/Membership.js";
import getNextSequence from "./generateId.js";
import { emitNotificationToUser } from "./socket.js";

/**
 * Persists a notification in MongoDB and immediately pushes it over Socket.IO.
 */
export const createAndEmitNotification = async ({
  recipientId,
  senderId = null,
  clubId = null,
  type = "GENERAL",
  title,
  message,
  link = "",
  referenceId = null,
}) => {
  if (!recipientId || !title || !message) return null;

  const notifi_id = await getNextSequence("notification_id", "NOTI");

  const doc = await Notification.create({
    notifi_id,
    recipient: "personal",
    recipient_id: recipientId,
    ...(senderId && { sender: senderId }),
    ...(clubId && { club: clubId }),
    type,
    title,
    message,
    link,
    ...(referenceId && { referenceId }),
    isRead: false,
    readAt: null,
  });

  const populated = await Notification.findById(doc._id)
    .populate("sender", "firstName lastName profilePhoto")
    .populate("club", "club_name club_id")
    .lean();

  emitNotificationToUser(recipientId, populated);
  return populated;
};

/**
 * Safely notifies a list of users (deduplicated, optionally excluding the sender).
 * Errors are logged and swallowed so notifications never break primary API actions.
 */
export const notifyUsers = async (
  recipientIds = [],
  { excludeSender = true, senderId = null, ...payload }
) => {
  try {
    const senderKey = senderId ? String(senderId) : null;
    const uniqueIds = [
      ...new Set(
        recipientIds
          .filter(Boolean)
          .map((id) => String(typeof id === "object" ? id._id || id : id))
          .filter((id) => !excludeSender || !senderKey || id !== senderKey)
      ),
    ];

    if (uniqueIds.length === 0) return [];

    const results = await Promise.all(
      uniqueIds.map((recipientId) =>
        createAndEmitNotification({ recipientId, senderId, ...payload })
      )
    );
    return results.filter(Boolean);
  } catch (error) {
    console.error("notifyUsers error:", error);
    return [];
  }
};

/**
 * Safely notifies every user with a specific global role (e.g., "Uni Admin").
 */
export const notifyRole = async (role, payload) => {
  try {
    const users = await User.find({ role }).select("_id").lean();
    return notifyUsers(
      users.map((u) => u._id),
      payload
    );
  } catch (error) {
    console.error("notifyRole error:", error);
    return [];
  }
};

/**
 * Safely notifies all members of a club (by Club MongoDB _id).
 */
export const notifyClubMembers = async (clubMongoId, payload) => {
  try {
    if (!clubMongoId) return [];
    const memberships = await Membership.find({ club_id: clubMongoId })
      .select("user_id")
      .lean();
    return notifyUsers(
      memberships.map((m) => m.user_id),
      { clubId: clubMongoId, ...payload }
    );
  } catch (error) {
    console.error("notifyClubMembers error:", error);
    return [];
  }
};

/**
 * Safely notifies all non-Uni-Admin users (e.g., for global announcements).
 */
export const notifyAllUsers = async (payload) => {
  try {
    const users = await User.find().select("_id").lean();
    return notifyUsers(
      users.map((u) => u._id),
      payload
    );
  } catch (error) {
    console.error("notifyAllUsers error:", error);
    return [];
  }
};
