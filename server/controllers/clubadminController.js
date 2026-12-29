import Club from "../models/ClubPage.js";
import Membership from "../models/Membership.js"; 
import Event from "../models/Event.js"; 
import Announcement from "../models/Announcement.js"; 
import AnnouncementRead from "../models/AnnouncementRead.js";
import ClubPost from "../models/ClubPost.js"; 
import mongoose from 'mongoose';
import { recalculateClubGamification } from "../utils/clubGamification.js";

import { ROLES } from "../rbac/ability.js";
import getNextSequence from "../utils/generateId.js";
import { notifyClubMembers } from "../utils/notify.js";

export const getAdminClub = async (req, res) => {
  try {
    // Extract the admin ID from the URL parameters
    const { adminId } = req.params;

    if (req.user?.role !== ROLES.UNI_ADMIN && req.user?.user_id !== adminId) {
      return res.status(403).json({
        success: false,
        message: "Access denied: you can only access your own managed club"
      });
    } 

    // Search for a club where the clubadmin_id matches AND status is 'aprove'
    const club = await Club.findOne({ 
        clubadmin_id: adminId,
        status: 'approved' 
    })
      .populate({
        path: "membership",
        populate: {
          path: "user_id",
          select: "user_id firstName lastName email academicYear profilePhoto createdAt"
        }
      })
      .populate('event')
      .populate('announcement')
      .populate({
        path: 'club_post',
        populate: [
          { path: 'comments.user_id', select: 'user_id firstName lastName profilePhoto' },
          { path: 'reactions.user_id', select: 'user_id firstName lastName profilePhoto' }
        ]
      });

    // If no club is found, or it exists but is still 'pending'
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "No approved club found for this admin.",
        admin_id: adminId
      });
    }

    const clubStats = await recalculateClubGamification(club._id);
    const clubData = club.toObject();
    if (clubStats) {
      clubData.gamificationScore = clubStats.gamificationScore;
      clubData.clubTier = clubStats.clubTier;
      clubData.scoreBreakdown = clubStats.scoreBreakdown;
    }

    // Return the successfully found and approved club
    return res.status(200).json({
      success: true,
      data: clubData
    });
  } catch (error) {
    console.error("Error fetching admin's club:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while retrieving the club.",
      error: error.message
    });
  }
};

export const getMyAdminClubs = async (req, res) => {
  try {
    const userId = req.user.id;
    const customUserId = req.user.user_id;

    const clubs = await Club.find({
      $or: [
        { createdBy: userId },
        ...(customUserId ? [{ clubadmin_id: customUserId }] : []),
        { clubadmin_id: userId },
      ],
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: clubs.length,
      data: clubs,
    });
  } catch (error) {
    console.error("Error fetching admin's clubs:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your clubs.",
    });
  }
};

export const getJoinedClubs = async (req, res) => {
  try {
    const userId = req.user.id;

    const memberships = await Membership.find({
      user_id: userId,
    }).populate("club_id");

    const joinedClubs = memberships
      .filter((membership) => membership.club_id)
      .map((membership) => membership.club_id);

    return res.status(200).json({
      success: true,
      count: joinedClubs.length,
      data: joinedClubs,
    });
  } catch (error) {
    console.error("Error fetching joined clubs:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve joined clubs.",
    });
  }
};

export const createAnnouncement = async (req, res) => {
  try {
    const { title, description, category } = req.body;

    // Validate required fields
    if (!title || !description || !title.trim() || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title and description are required."
      });
    }
    console.log("Logged-in user details:", {
  id: req.user.id,
  user_id: req.user.user_id,
  role: req.user.role
});

console.log(
  "Approved clubs:",
  await Club.find({ status: "approved" })
    .select("club_id club_name clubadmin_id createdBy status")
);

    // Find the approved club managed by the logged-in admin
    const club = await Club.findOne({
  clubadmin_id:  req.user.user_id,
  status: "approved"
});

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "No approved club found for this admin."
      });
    }

    // Create announcement as a draft
    const announcement = await Announcement.create({
      announcement_id: await getNextSequence("announcement_id", "ANN"),
      club_id: club.club_id,
      title: title.trim(),
      description: description.trim(),
      category,
      status: "draft",
      createdBy: req.user.id
    });

    // Link announcement to the club
    club.announcement.push(announcement._id);
    await club.save();

    // Recalculate club score
    await recalculateClubGamification(club._id);

    return res.status(201).json({
      success: true,
      message: "Announcement created successfully as a draft.",
      data: announcement
    });

  } catch (error) {
    console.error("Create announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create announcement.",
      error: error.message
    });
  }
};

export const updateAnnouncement = async (req, res) => {
  try {
    const { announcementId } = req.params;
    const { title, description, category } = req.body;

    // Find the club managed by the logged-in admin
   const club = await Club.findOne({
  clubadmin_id:  req.user.user_id,
  status: "approved"
});

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "No approved club found for this admin."
      });
    }

    // Find the announcement belonging to this club
    const announcement = await Announcement.findOne({
      announcement_id: announcementId,
      club_id: club.club_id
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found."
      });
    }

    // Update only the fields provided
    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title cannot be empty."
        });
      }
      announcement.title = title.trim();
    }

    if (description !== undefined) {
      if (!description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Description cannot be empty."
        });
      }
      announcement.description = description.trim();
    }

    if (category !== undefined) {
      announcement.category = category;
    }

    await announcement.save();

    return res.status(200).json({
      success: true,
      message: "Announcement updated successfully.",
      data: announcement
    });

  } catch (error) {
    console.error("Update announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update announcement.",
      error: error.message
    });
  }
};

export const publishAnnouncement = async (req, res) => {
  try {
    const { announcementId } = req.params;

    // Find the club managed by the logged-in admin
    const club = await Club.findOne({
  clubadmin_id:  req.user.user_id,
  status: "approved"
});

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "No approved club found for this admin."
      });
    }

    // Find the announcement belonging to this club
    const announcement = await Announcement.findOne({
      announcement_id: announcementId,
      club_id: club.club_id
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found."
      });
    }

    // Check whether it is already published
    if (announcement.status === "published") {
      return res.status(400).json({
        success: false,
        message: "This announcement is already published."
      });
    }

    // Publish announcement
    announcement.status = "published";
    announcement.publishedAt = new Date();

    await announcement.save();

    notifyClubMembers(club._id, {
      senderId: req.user.id,
      type: "ANNOUNCEMENT",
      title: `New Announcement: ${club.club_name}`,
      message: announcement.title,
      link: "/announcements",
      referenceId: announcement._id,
    });

    return res.status(200).json({
      success: true,
      message: "Announcement published successfully.",
      data: announcement
    });

  } catch (error) {
    console.error("Publish announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to publish announcement.",
      error: error.message
    });
  }
};


export const deleteAnnouncement = async (req, res) => {
  try {
    const { announcementId } = req.params;

    // Find the approved club managed by the logged-in admin
    const club = await Club.findOne({
      clubadmin_id: req.user.user_id,
      status: "approved"
    });

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "No approved club found for this admin."
      });
    }

    // Find an announcement belonging to this club
    const announcement = await Announcement.findOne({
      announcement_id: announcementId,
      club_id: club.club_id
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found or you are not authorized to delete it."
      });
    }

    // Delete related read tracking records and the announcement
    await Promise.all([
      AnnouncementRead.deleteMany({ announcement: announcement._id }),
      Announcement.deleteOne({ _id: announcement._id }),
      Club.updateOne(
        { _id: club._id },
        { $pull: { announcement: announcement._id } }
      )
    ]);

    return res.status(200).json({
      success: true,
      message: "Announcement deleted successfully."
    });

  } catch (error) {
    console.error("Delete club announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete announcement.",
      error: error.message
    });
  }
};


export const getAdminAnnouncements = async (req, res) => {
  try {
    console.log("Logged-in Club Admin:", {
      id: req.user.id,
      user_id: req.user.user_id,
      role: req.user.role
    });

    const matchingClubs = await Club.find({
      $or: [
        { clubadmin_id: req.user.user_id },
        { createdBy: req.user.id }
      ]
    }).select("club_id club_name clubadmin_id createdBy status");

    console.log("Matching clubs:", matchingClubs);

    const club = await Club.findOne({
  clubadmin_id:  req.user.user_id,
  status: "approved"
    }).select("club_id club_name");

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "No approved club found for this admin."
      });
    }

    const announcements = await Announcement.find({
      club_id: club.club_id
    }).sort({ createdAt: -1 }).lean();

    return res.status(200).json({
      success: true,
      club_name: club.club_name,
      count: announcements.length,
      announcements
    });

  } catch (error) {
    console.error("Get admin announcements error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve announcements.",
      error: error.message
    });
  }
};


