
import Membership from "../models/Membership.js";
import Announcement from "../models/Announcement.js";
import Club from "../models/ClubPage.js";

// Get published global announcements and announcements
// from clubs joined by the logged-in user
export const getMyClubAnnouncements = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Get the user's joined clubs
    const memberships = await Membership.find({
      user_id: userId
    })
      .populate("club_id", "club_id club_name")
      .lean();

    const joinedClubIds = memberships
      .map((membership) => membership.club_id?.club_id)
      .filter(Boolean);

    // 2. Get published global announcements
    const globalAnnouncements = await Announcement.find({
      announcement_type: "global",
      status: "published"
    })
      .sort({ publishedAt: -1, createdAt: -1 })
      .lean();

    // 3. Get published announcements from joined clubs
    let clubAnnouncements = [];

    if (joinedClubIds.length > 0) {
      clubAnnouncements = await Announcement.find({
        announcement_type: "club",
        club_id: { $in: joinedClubIds },
        status: "published"
      })
        .sort({ publishedAt: -1, createdAt: -1 })
        .lean();
    }

    // 4. Get club names
    const clubs = await Club.find({
      club_id: { $in: joinedClubIds }
    })
      .select("club_id club_name")
      .lean();

    const clubNameMap = new Map(
      clubs.map((club) => [club.club_id, club.club_name])
    );

    // 5. Add display names to announcements
    const formattedGlobalAnnouncements = globalAnnouncements.map(
      (announcement) => ({
        ...announcement,
        club_name: "University"
      })
    );

    const formattedClubAnnouncements = clubAnnouncements.map(
      (announcement) => ({
        ...announcement,
        club_name:
          clubNameMap.get(announcement.club_id) || "Unknown club"
      })
    );

    // 6. Combine and sort announcements
    const result = [
      ...formattedGlobalAnnouncements,
      ...formattedClubAnnouncements
    ].sort(
      (a, b) =>
        new Date(b.publishedAt || b.createdAt) -
        new Date(a.publishedAt || a.createdAt)
    );

    return res.status(200).json({
      success: true,
      count: result.length,
      announcements: result
    });

  } catch (error) {
    console.error("Get announcements error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve announcements."
    });
  }
};
