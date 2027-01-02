console.log("AUTH MIDDLEWARE FILE LOADED");
import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET } from "../config.js";
import User from "../models/User.js";
import Membership from "../models/Membership.js";
import Club from "../models/ClubPage.js";
import { defineAbilityFor, ROLES } from "../rbac/ability.js";

export const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }
  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET);
    const dbUser = await User.findById(decoded.id).select("user_id role").lean();

    if (!dbUser) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    const [execMemberships, managedClubs] = await Promise.all([
      Membership.find({
        user_id: dbUser._id,
        club_role: { $in: ["Secretary", "Treasure"] },
      })
        .populate("club_id", "club_id")
        .lean(),
      dbUser.role === ROLES.CLUB_ADMIN
        ? Club.find({
            $or: [
              ...(dbUser.user_id ? [{ clubadmin_id: dbUser.user_id }] : []),
              { createdBy: dbUser._id },
            ],
          })
            .select("club_id")
            .lean()
        : Promise.resolve([]),
    ]);

    const managedClubIds = [];
    managedClubs.forEach((c) => {
      if (c.club_id) managedClubIds.push(c.club_id);
      if (c._id) managedClubIds.push(String(c._id));
    });

    req.user = {
      id: String(dbUser._id),
      user_id: dbUser.user_id,
      role: dbUser.role,
      managedClubIds,
      memberships: execMemberships.map((m) => ({
        clubMongoId: m.club_id?._id
          ? String(m.club_id._id)
          : m.club_id
          ? String(m.club_id)
          : undefined,
        clubCustomId: m.club_id?.club_id,
        club_role: m.club_role,
      })),
    };
    req.ability = defineAbilityFor(req.user);
    next();
  } catch (err) {
    return res.status(403).json({ message: "Invalid token" });
  }
};

/**
 * CASL RBAC route-level authorization middleware.
 * Example: authorize("update", "Club") or authorize("assign", "ClubAdminAssignment")
 */
export const authorize = (action, subjectArg, deniedMessage = "Access denied") => {
  return (req, res, next) => {
    const ability = req.ability || defineAbilityFor(req.user);

    console.log("--------------------------------");
    console.log("USER ROLE:", req.user?.role);
    console.log("ACTION:", action);
    console.log("SUBJECT:", subjectArg);
    console.log(
      "CAN MANAGE CONSOLE:",
      ability.can("manage", "ClubManagementConsole")
    );
    console.log(
      "CAN PERFORM REQUESTED ACTION:",
      ability.can(action, subjectArg)
    );
    console.log("--------------------------------");

    if (!ability.can(action, subjectArg)) {
      return res.status(403).json({
        success: false,
        message: deniedMessage
      });
    }

    next();
  };
};

/**
 * Returns true if the request carries a valid Bearer access token.
 * Used on public endpoints to serve sanitized payloads to guests.
 */
export const hasValidAuthToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.split(" ")[1];
  if (!token) return false;
  try {
    jwt.verify(token, ACCESS_TOKEN_SECRET);
    return true;
  } catch {
    return false;
  }
};

/**
 * Legacy role-list check retained for compatibility where needed.
 */
export const verifyRole = (...roles) => {
  const allowedRoles = roles.flat();
  return (req, res, next) => {
    const userRole = req.user?.role;
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  };
};
