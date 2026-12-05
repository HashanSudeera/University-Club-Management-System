
import Membership from "../models/Membership.js";
import Announcement from "../models/Announcement.js";
import AnnouncementRead from "../models/AnnouncementRead.js";
import Club from "../models/ClubPage.js";
import { toAnnouncementSubject } from "../rbac/ability.js";

// Helper: Find an announcement visible to this user
const findVisibleAnnouncement = async (req, announcementId) => {
  const userId = req.user.id;
  const userRole = req.user.role;
  const customUserId = req.user.user_id;

  const announcement = await Announcement.findOne({
    announcement_id: announcementId,
    status: "published",
  });

  if (!announcement) {
    return null;
  }

  // Global announcements are visible to everyone
  if (announcement.announcement_type === "global") {
    return announcement;
  }

  // Find the club associated with this announcement
  const club = await Club.findOne({
    club_id: announcement.club_id,
  }).select("_id clubadmin_id");

  if (!club) {
    return null;
  }

  // Allow Uni Admin or the Club Admin of this club to access the announcement
  if (
    userRole === "Uni Admin" ||
    (userRole === "Club Admin" && club.clubadmin_id === customUserId)
  ) {
    return announcement;
  }

  // Otherwise, check whether the user is a member of this club
  const membership = await Membership.findOne({
    user_id: userId,
    club_id: club._id,
  });

  if (!membership) {
    return null;
  }

  return announcement;
};


// Get published announcements and their read status
export const getMyClubAnnouncements = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const customUserId = req.user.user_id;

    const isUniAdmin = userRole === "Uni Admin";

    // 1. Get published global announcements
    const globalAnnouncements = await Announcement.find({
      announcement_type: "global",
      status: "published",
    })
      .sort({ publishedAt: -1, createdAt: -1 })
      .lean();

    // 2. Get published club announcements
    // Uni Admin sees all published club announcements without needing to join clubs.
    let clubAnnouncements = [];

    if (isUniAdmin) {
      clubAnnouncements = await Announcement.find({
        announcement_type: "club",
      })
        .sort({ publishedAt: -1, createdAt: -1 })
        .lean();
    } else {
      // Get clubs joined by the logged-in user
      const memberships = await Membership.find({
        user_id: userId,
      })
        .populate("club_id", "club_id club_name")
        .lean();

      const joinedClubIds = memberships
        .map((membership) => membership.club_id?.club_id)
        .filter(Boolean);

      // Get clubs managed by this Club Admin
      let adminClubIds = [];

      if (userRole === "Club Admin") {
        const adminClubs = await Club.find({
          clubadmin_id: customUserId,
        })
          .select("club_id")
          .lean();

        adminClubIds = adminClubs.map((club) => club.club_id);
      }

      // Combine joined clubs and administered clubs
      const visibleClubIds = [
        ...new Set([...joinedClubIds, ...adminClubIds]),
      ];

      if (visibleClubIds.length > 0) {
        clubAnnouncements = await Announcement.find({
          announcement_type: "club",
          club_id: { $in: visibleClubIds },
          status: "published",
        })
          .sort({ publishedAt: -1, createdAt: -1 })
          .lean();
      }
    }

    // 3. Get club names for the fetched club announcements
    const announcementClubIds = [
      ...new Set(
        clubAnnouncements
          .map((announcement) => announcement.club_id)
          .filter(Boolean)
      ),
    ];

    const clubs =
      announcementClubIds.length > 0
        ? await Club.find({
            club_id: { $in: announcementClubIds },
          })
            .select("club_id club_name")
            .lean()
        : [];

    const clubNameMap = new Map(
      clubs.map((club) => [
        club.club_id,
        club.club_name,
      ])
    );

    // 7. Add display names
    const formattedGlobalAnnouncements = globalAnnouncements.map(
      (announcement) => ({
        ...announcement,
        club_name: "University",
      })
    );

    const formattedClubAnnouncements = clubAnnouncements.map(
      (announcement) => ({
        ...announcement,
        club_name:
          clubNameMap.get(announcement.club_id) || "Unknown club",
      })
    );

    // 8. Combine and sort announcements
    const result = [
      ...formattedGlobalAnnouncements,
      ...formattedClubAnnouncements,
    ].sort(
      (a, b) =>
        new Date(b.publishedAt || b.createdAt) -
        new Date(a.publishedAt || a.createdAt)
    );

    // 9. Retrieve this user's read records
    const announcementIds = result.map(
      (announcement) => announcement._id
    );

    const readRecords = await AnnouncementRead.find({
      user_id: userId,
      announcement: { $in: announcementIds },
    })
      .select("announcement readAt")
      .lean();

    // 10. Create read status lookup
    const readMap = new Map(
      readRecords.map((record) => [
        String(record.announcement),
        record.readAt,
      ])
    );

    // 11. Attach read/unread status
    const announcementsWithReadStatus = result.map(
      (announcement) => {
        const readAt = readMap.get(String(announcement._id));

        return {
          ...announcement,
          isRead: Boolean(readAt),
          readAt: readAt || null,
        };
      }
    );

    return res.status(200).json({
      success: true,
      count: announcementsWithReadStatus.length,
      announcements: announcementsWithReadStatus,
    });

  } catch (error) {
    console.error("Get announcements error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve announcements.",
    });
  }
};


// Mark announcement as READ
export const markAnnouncementRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { announcementId } = req.params;

    // Verify that the announcement is visible to this user
    const announcement = await findVisibleAnnouncement(
      req,
      announcementId
    );

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found or access denied.",
      });
    }

    if (
      req.ability &&
      !req.ability.can("trackRead", toAnnouncementSubject(announcement))
    ) {
      return res.status(403).json({
        success: false,
        message: "Your role does not track read status for this announcement.",
      });
    }

    // Create a read record if one does not already exist
    const readRecord = await AnnouncementRead.findOneAndUpdate(
      {
        user_id: userId,
        announcement: announcement._id,
      },
      {
        $setOnInsert: {
          readAt: new Date(),
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Announcement marked as read.",
      isRead: true,
      readAt: readRecord.readAt,
    });

  } catch (error) {
    console.error("Mark announcement read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark announcement as read.",
    });
  }
};


// Mark announcement as UNREAD
export const markAnnouncementUnread = async (req, res) => {
  try {
    const userId = req.user.id;
    const { announcementId } = req.params;

    // Verify that the announcement is visible to this user
    const announcement = await findVisibleAnnouncement(
      req,
      announcementId
    );

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found or access denied.",
      });
    }

    if (
      req.ability &&
      !req.ability.can("trackRead", toAnnouncementSubject(announcement))
    ) {
      return res.status(403).json({
        success: false,
        message: "Your role does not track read status for this announcement.",
      });
    }

    // Remove only this user's read record
    await AnnouncementRead.deleteOne({
      user_id: userId,
      announcement: announcement._id,
    });

    return res.status(200).json({
      success: true,
      message: "Announcement marked as unread.",
      isRead: false,
    });

  } catch (error) {
    console.error("Mark announcement unread error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark announcement as unread.",
    });
  }
};
