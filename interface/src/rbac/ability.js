import { AbilityBuilder, createMongoAbility, subject } from '@casl/ability';

export const ROLES = {
  UNI_ADMIN: 'Uni Admin',
  CLUB_ADMIN: 'Club Admin',
  CLUB_MEMBER: 'Club Member',
};

export const CLUB_ROLES = ['Member', 'Secretary', 'Treasure'];
export const ROLE_SORT_ORDER = ['member', 'treasure', 'secretary', 'club admin'];

/**
 * Wrap a Club object as a CASL subject with normalized string IDs
 * so ownership/admin and per-club executive conditions match cleanly in UI checks.
 */
export const toClubSubject = (club) => {
  if (!club) return 'Club';
  const createdById =
    typeof club.createdBy === 'object' ? club.createdBy?._id : club.createdBy;

  return subject('Club', {
    _id: club._id ? String(club._id) : undefined,
    club_id: club.club_id,
    clubadmin_id: club.clubadmin_id || undefined,
    createdBy: createdById ? String(createdById) : undefined,
    status: club.status,
  });
};

/**
 * Wrap a ClubPost comment as a CASL subject for comment deletion checks.
 */
export const toClubCommentSubject = (comment, club) => {
  if (!comment) return 'ClubComment';
  const rawCommentUser = comment.user_id || comment.user;
  const commentUserId =
    typeof rawCommentUser === 'object' ? rawCommentUser?._id : rawCommentUser;
  const createdById =
    club && typeof club.createdBy === 'object'
      ? club.createdBy?._id
      : club?.createdBy;

  return subject('ClubComment', {
    userId: commentUserId ? String(commentUserId) : undefined,
    clubadmin_id: club?.clubadmin_id || undefined,
    createdBy: createdById ? String(createdById) : undefined,
  });
};

/**
 * Wrap an Event object as a CASL subject so creator, club admin, and Uni Admin permissions match cleanly.
 */
export const toEventSubject = (event) => {
  if (!event) return 'Event';
  const createdById =
    typeof event.createdBy === 'object' ? event.createdBy?._id : event.createdBy;

  return subject('Event', {
    _id: event._id ? String(event._id) : undefined,
    event_id: event.event_id,
    club_id: event.club_id || undefined,
    createdBy: createdById ? String(createdById) : undefined,
  });
};

/**
 * Wrap an EventRegister object as a CASL subject for pass cancellations.
 */
export const toEventRegistrationSubject = (registration, event) => {
  if (!registration) return 'EventRegistration';
  const rawRegUser = registration.user_id || registration.user;
  const regUserId =
    typeof rawRegUser === 'object' ? rawRegUser?._id : rawRegUser;
  const eventObj =
    event || (typeof registration.event_id === 'object' ? registration.event_id : null);
  const createdById =
    eventObj && typeof eventObj.createdBy === 'object'
      ? eventObj.createdBy?._id
      : eventObj?.createdBy;

  return subject('EventRegistration', {
    userId: regUserId ? String(regUserId) : undefined,
    club_id: eventObj?.club_id || undefined,
    createdBy: createdById ? String(createdById) : undefined,
  });
};

/**
 * Wrap an Announcement object as a CASL subject so type, club ownership,
 * and read-tracking permissions evaluate uniformly in React and on the server.
 */
export const toAnnouncementSubject = (announcement) => {
  if (!announcement) return 'Announcement';

  return subject('Announcement', {
    _id: announcement._id ? String(announcement._id) : undefined,
    announcement_id: announcement.announcement_id,
    announcement_type: announcement.announcement_type,
    club_id: announcement.club_id || undefined,
    status: announcement.status,
  });
};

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
    if (role !== 'Treasure' && role !== 'Secretary') continue;

    const rawClub = m.club_id;
    const clubMongoId =
      m.clubMongoId ||
      (rawClub && typeof rawClub === 'object' ? rawClub._id : rawClub);
    const clubCustomId =
      m.clubCustomId ||
      (rawClub && typeof rawClub === 'object' ? rawClub.club_id : undefined);

    const mongoCond = clubMongoId ? { _id: String(clubMongoId) } : null;
    const customCond = clubCustomId ? { club_id: clubCustomId } : null;

    // 1) Upload club post
    if (mongoCond) can('uploadPost', 'Club', mongoCond);
    if (customCond) can('uploadPost', 'Club', customCond);

    // 2) Add new announcement
    can('create', 'Announcement');
    if (mongoCond) can('createAnnouncement', 'Club', mongoCond);
    if (customCond) can('createAnnouncement', 'Club', customCond);

    // 3) Add new event (Secretary only)
    if (role === 'Secretary') {
      can('create', 'Event');
      if (mongoCond) can('createEvent', 'Club', mongoCond);
      if (customCond) can('createEvent', 'Club', customCond);
    }
  }
};

/**
 * Build the CASL MongoAbility instance matching the backend permission rules.
 */
export const defineAbilityFor = (user) => {
  const { can, cannot, build } = new AbilityBuilder(createMongoAbility);

  if (!user) {
    can('read', ['Club', 'Event', 'Ranking']);
    return build();
  }

  const rawId = user._id || user.id || user.userId;
  const userId = rawId ? String(rawId) : null;
  const customUserId = user.user_id || null;
  const role = user.role;
  const managedClubIds = Array.isArray(user.managedClubIds)
    ? user.managedClubIds.map((cid) => String(cid)).filter(Boolean)
    : [];

  if (role === ROLES.UNI_ADMIN) {
    can('manage', [
      'Club',
      'ClubPost',
      'ClubComment',
      'ClubMember',
      'ClubAdminAssignment',
      'ClubAdminRequest',
      'ClubManagementConsole',
      'Event',
      'EventRegistration',
      'Announcement',
      'PlatformStats',
      'Ranking',
      'UserProfile',
    ]);
    cannot('join', 'Club');
    cannot('leave', 'Club');
    cannot('register', 'Event');
    cannot('viewMemberRank', 'Ranking');
    cannot('viewOwnClubProgress', 'Ranking');
    cannot('manageClub', 'Announcement');
    cannot('createClub', 'Announcement');
    cannot('trackRead', 'Announcement');
    return build();
  }

  if (role === ROLES.CLUB_ADMIN) {
    can('create', 'Club');
    can('read', 'Club');
    can('manage', 'ClubManagementConsole');

    const clubAdminActions = [
      'update',
      'manage',
      'manageMembers',
      'managePosts',
      'uploadPost',
      'createAnnouncement',
      'createEvent',
    ];

    if (customUserId) {
      can(clubAdminActions, 'Club', { clubadmin_id: customUserId });
      can(['create', 'update', 'delete'], 'ClubPost', { clubadmin_id: customUserId });
      can('manage', 'ClubMember', { clubadmin_id: customUserId });
      can('delete', 'ClubComment', { clubadmin_id: customUserId });
    }

    if (userId) {
      can(clubAdminActions, 'Club', { createdBy: userId });
      can(['create', 'update', 'delete'], 'ClubPost', { createdBy: userId });
      can('manage', 'ClubMember', { createdBy: userId });
      can('delete', 'ClubComment', { createdBy: userId });
      can('delete', 'ClubComment', { userId });

      can(['update', 'delete', 'manageParticipants', 'checkIn'], 'Event', {
        createdBy: userId,
      });
      can('cancel', 'EventRegistration', { userId });
      can('cancel', 'EventRegistration', { createdBy: userId });
      can(['read', 'update'], 'UserProfile', { userId });
    }

    for (const clubIdentifier of managedClubIds) {
      can(['update', 'delete', 'manageParticipants', 'checkIn'], 'Event', {
        club_id: clubIdentifier,
      });
      can('cancel', 'EventRegistration', { club_id: clubIdentifier });
      can(['update', 'delete', 'publish'], 'Announcement', {
        announcement_type: 'club',
        club_id: clubIdentifier,
      });
    }

    // Club Admins can join and participate in OTHER approved clubs as members or exec roles
    can('join', 'Club', { status: 'approved' });
    can('leave', 'Club');
    if (customUserId) {
      cannot('join', 'Club', { clubadmin_id: customUserId });
      cannot('leave', 'Club', { clubadmin_id: customUserId });
    }
    if (userId) {
      cannot('join', 'Club', { createdBy: userId });
      cannot('leave', 'Club', { createdBy: userId });
    }

    can(['react', 'comment'], 'ClubPost');
    can(['create', 'read', 'register', 'attend', 'feedback', 'volunteer'], 'Event');
    can(['create', 'read', 'manageClub', 'createClub'], 'Announcement');
    can('trackRead', 'Announcement', { announcement_type: 'global' });
    can(['read', 'viewOwnClubProgress', 'viewMemberRank'], 'Ranking');
    can('read', 'ClubMemberProfile');

    grantExecutiveMembershipAbilities(can, user.memberships);
    return build();
  }

  // Default: Club Member (+ any per-club Secretary / Treasure permissions)
  can('read', 'Club');
  can('join', 'Club', { status: 'approved' });
  can('leave', 'Club');
  can(['react', 'comment'], 'ClubPost');
  if (userId) {
    can('delete', 'ClubComment', { userId });
    can('cancel', 'EventRegistration', { userId });
    can(['read', 'update'], 'UserProfile', { userId });
  }
  can(['read', 'register', 'attend', 'feedback', 'volunteer'], 'Event');
  can(['read', 'trackRead'], 'Announcement');
  can(['read', 'viewMemberRank'], 'Ranking');
  can('read', 'ClubMemberProfile');

  grantExecutiveMembershipAbilities(can, user.memberships);
  return build();
};

export const getDefaultAbility = () => defineAbilityFor(null);
