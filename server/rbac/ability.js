import { AbilityBuilder, createMongoAbility, subject } from "@casl/ability";

export const ROLES = {
  UNI_ADMIN: "Uni Admin",
  CLUB_ADMIN: "Club Admin",
  CLUB_MEMBER: "Club Member",
};

export const CLUB_ROLES = ["Member", "Secretary", "Treasure"];

/**
 * Wrap a Club document/object into a normalized CASL subject
 * so conditions on `_id`, `club_id`, `clubadmin_id`, `createdBy`, and `status` compare cleanly.
 */
export const toClubSubject = (club) => {
  if (!club) return "Club";
  const createdById =
    typeof club.createdBy === "object" ? club.createdBy?._id : club.createdBy;

  return subject("Club", {
    _id: club._id ? String(club._id) : undefined,
    club_id: club.club_id,
    clubadmin_id: club.clubadmin_id || undefined,
    createdBy: createdById ? String(createdById) : undefined,
    status: club.status,
  });
};

/**
 * Wrap a ClubPost comment into a normalized CASL subject
 * so comment owners and club/university admins can delete comments.
 */
export const toClubCommentSubject = (comment, club) => {
  if (!comment) return "ClubComment";
  const rawCommentUser = comment.user_id || comment.user;
  const commentUserId =
    typeof rawCommentUser === "object" ? rawCommentUser?._id : rawCommentUser;
  const createdById =
    club && typeof club.createdBy === "object"
      ? club.createdBy?._id
      : club?.createdBy;

  return subject("ClubComment", {
    userId: commentUserId ? String(commentUserId) : undefined,
    clubadmin_id: club?.clubadmin_id || undefined,
    createdBy: createdById ? String(createdById) : undefined,
  });
};

/**
 * Wrap an Event document into a normalized CASL subject
 * so event creator / hosting club admin / Uni Admin permissions evaluate uniformly.
 */
export const toEventSubject = (event) => {
  if (!event) return "Event";
  const createdById =
    typeof event.createdBy === "object" ? event.createdBy?._id : event.createdBy;

  return subject("Event", {
    _id: event._id ? String(event._id) : undefined,
    event_id: event.event_id,
    club_id: event.club_id || undefined,
    createdBy: createdById ? String(createdById) : undefined,
  });
};

/**
 * Wrap an EventRegister pass into a normalized CASL subject for cancellations.
 */
export const toEventRegistrationSubject = (registration, event) => {
  if (!registration) return "EventRegistration";
  const rawRegUser = registration.user_id || registration.user;
  const regUserId =
    typeof rawRegUser === "object" ? rawRegUser?._id : rawRegUser;
  const eventObj =
    event || (typeof registration.event_id === "object" ? registration.event_id : null);
  const createdById =
    eventObj && typeof eventObj.createdBy === "object"
      ? eventObj.createdBy?._id
      : eventObj?.createdBy;

  return subject("EventRegistration", {
    userId: regUserId ? String(regUserId) : undefined,
    club_id: eventObj?.club_id || undefined,
    createdBy: createdById ? String(createdById) : undefined,
  });
};

/**
 * Wrap an Announcement document/object into a normalized CASL subject
 * so type, club ownership, and read-tracking permissions evaluate uniformly.
 */
export const toAnnouncementSubject = (announcement) => {
  if (!announcement) return "Announcement";

  return subject("Announcement", {
    _id: announcement._id ? String(announcement._id) : undefined,
    announcement_id: announcement.announcement_id,
    announcement_type: announcement.announcement_type,
    club_id: announcement.club_id || undefined,
    status: announcement.status,
  });
};

/**
 * Wrap a UserProfile target userId as a CASL subject so users can only view/edit
 * their own profile unless they have Uni Admin management access.
 */
export const toUserProfileSubject = (targetUserId) =>
  targetUserId ? subject("UserProfile", { userId: String(targetUserId) }) : "UserProfile";

/**
 * Apply per-club executive permissions (Secretary / Treasure) from memberships.
 *
 * Treasure:
 *   1) upload club post
 *   2) add new announcement
 * Secretary:
 *   1) upload club post
 *   2) add new announcement
 *   3) add new event
 */

const grantExecutiveMembershipAbilities = (can, memberships = []) => {
  if (!Array.isArray(memberships)) return;

  for (const m of memberships) {
    if (!m) continue;

    const role = m.club_role;

    if (role !== "Treasure" && role !== "Secretary") continue;

    const rawClub = m.club_id;

    const clubMongoId =
      m.clubMongoId ||
      (rawClub && typeof rawClub === "object" ? rawClub._id : rawClub);

    const clubCustomId =
      m.clubCustomId ||
      (rawClub && typeof rawClub === "object" ? rawClub.club_id : undefined);

    const mongoCond = clubMongoId
      ? { _id: String(clubMongoId) }
      : null;

    const customCond = clubCustomId
      ? { club_id: clubCustomId }
      : null;

    // Secretary and Treasure can upload club posts
    if (mongoCond) can("uploadPost", "Club", mongoCond);
    if (customCond) can("uploadPost", "Club", customCond);

    // Secretary can create new events
    if (role === "Secretary") {
      can("create", "Event");

      if (mongoCond) can("createEvent", "Club", mongoCond);
      if (customCond) can("createEvent", "Club", customCond);
    }
  }
};

/**
 * Build CASL MongoAbility instance for the authenticated (or guest) user.
 */
export const defineAbilityFor = (user) => {
  const { can, cannot, build } = new AbilityBuilder(createMongoAbility);

  if (!user) {
    can("read", ["Club", "Event", "Ranking"]);
    return build();
  }

  const userId =
    user.id || user._id || user.userId
      ? String(user.id || user._id || user.userId)
      : null;
  const customUserId = user.user_id || null;
  const role = user.role;
  const managedClubIds = Array.isArray(user.managedClubIds)
    ? user.managedClubIds.map((cid) => String(cid)).filter(Boolean)
    : [];

  if (role === ROLES.UNI_ADMIN) {
    can("manage", [
      "Club",
      "ClubPost",
      "ClubComment",
      "ClubMember",
      "ClubAdminAssignment",
      "ClubAdminRequest",
      "ClubManagementConsole",
      "Event",
      "EventRegistration",
      "Announcement",
      "PlatformStats",
      "Ranking",
      "UserProfile",
    ]);
    // University Admins oversee clubs/events and are excluded from student enrollments & member XP ranks
    cannot("join", "Club");
    cannot("leave", "Club");
    cannot("register", "Event");
    cannot("viewMemberRank", "Ranking");
    cannot("viewOwnClubProgress", "Ranking");
    cannot("manageClub", "Announcement");
    cannot("createClub", "Announcement");
    cannot("trackRead", "Announcement");
    return build();
  }

  if (role === ROLES.CLUB_ADMIN) {
    can("create", "Club");
    can("read", "Club");
    can("read", "ClubManagementConsole");
    can("manage", "ClubManagementConsole");

    const clubAdminActions = [
      "update",
      "manage",
      "manageMembers",
      "managePosts",
      "uploadPost",
      "createAnnouncement",
      "createEvent",
    ];

    if (customUserId) {
      can(clubAdminActions, "Club", { clubadmin_id: customUserId });
      can(["create", "update", "delete"], "ClubPost", { clubadmin_id: customUserId });
      can("manage", "ClubMember", { clubadmin_id: customUserId });
      can("delete", "ClubComment", { clubadmin_id: customUserId });
    }

    if (userId) {
      can(clubAdminActions, "Club", { createdBy: userId });
      can(["create", "update", "delete"], "ClubPost", { createdBy: userId });
      can("manage", "ClubMember", { createdBy: userId });
      can("delete", "ClubComment", { createdBy: userId });
      can("delete", "ClubComment", { userId });

      can(["update", "delete", "manageParticipants", "checkIn"], "Event", {
        createdBy: userId,
      });
      can("cancel", "EventRegistration", { userId });
      can("cancel", "EventRegistration", { createdBy: userId });
      can(["read", "update"], "UserProfile", { userId });
    }

    for (const clubIdentifier of managedClubIds) {
      can(["update", "delete", "manageParticipants", "checkIn"], "Event", {
        club_id: clubIdentifier,
      });
      can("cancel", "EventRegistration", { club_id: clubIdentifier });
      can(["update", "delete", "publish"], "Announcement", {
        announcement_type: "club",
        club_id: clubIdentifier,
      });
    }

    // Club Admins can join/participate in OTHER clubs as regular members or exec roles
    can("join", "Club", { status: "approved" });
    can("leave", "Club");
    if (customUserId) {
      cannot("join", "Club", { clubadmin_id: customUserId });
      cannot("leave", "Club", { clubadmin_id: customUserId });
    }
    if (userId) {
      cannot("join", "Club", { createdBy: userId });
      cannot("leave", "Club", { createdBy: userId });
    }

    can(["react", "comment"], "ClubPost");
    can(["create", "read", "register", "attend", "feedback", "volunteer"], "Event");
    can(["create", "read", "manageClub", "createClub"], "Announcement");
    can("trackRead", "Announcement", { announcement_type: "global" });
    can(["read", "viewOwnClubProgress", "viewMemberRank"], "Ranking");
    can("read", "ClubMemberProfile");

    grantExecutiveMembershipAbilities(can, user.memberships);
    return build();
  }

  // Default: Club Member (+ any per-club Secretary / Treasure permissions)
  can("read", "Club");
  can("join", "Club", { status: "approved" });
  can("leave", "Club");
  can(["react", "comment"], "ClubPost");
  if (userId) {
    can("delete", "ClubComment", { userId });
    can("cancel", "EventRegistration", { userId });
    can(["read", "update"], "UserProfile", { userId });
  }
  can(["read", "register", "attend", "feedback", "volunteer"], "Event");
  can(["read", "trackRead"], "Announcement");
  can(["read", "viewMemberRank"], "Ranking");
  can("read", "ClubMemberProfile");

  grantExecutiveMembershipAbilities(can, user.memberships);
  return build();
};
