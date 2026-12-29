import Announcement from "../models/Announcement.js";
import AnnouncementRead from "../models/AnnouncementRead.js";
import Club from "../models/ClubPage.js";
import getNextSequence from "../utils/generateId.js";
import { notifyAllUsers } from "../utils/notify.js";


// CREATE GLOBAL ANNOUNCEMENT
export const createGlobalAnnouncement = async (req, res) => {
  try {
    const { title, description, category, status } = req.body;

    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title and description are required."
      });
    }

    const announcementStatus = status || "draft";

    if (!["draft", "published"].includes(announcementStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement status."
      });
    }

    const announcement = await Announcement.create({
      announcement_id: await getNextSequence("announcement_id", "ANN"),
      announcement_type: "global",
      title: title.trim(),
      description: description.trim(),
      category: category || "General",
      status: announcementStatus,
      createdBy: req.user.id,
      publishedAt:
        announcementStatus === "published" ? new Date() : null
    });

    if (announcementStatus === "published") {
      notifyAllUsers({
        senderId: req.user.id,
        type: "ANNOUNCEMENT",
        title: "New University Announcement",
        message: announcement.title,
        link: "/announcements",
        referenceId: announcement._id,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Global announcement created successfully.",
      announcement
    });

  } catch (error) {
    console.error("Create global announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create global announcement."
    });
  }
};


// GET ALL GLOBAL ANNOUNCEMENTS
export const getGlobalAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find({
      announcement_type: "global"
    })
      .sort({ createdAt: -1 })
      .populate("createdBy", "firstName lastName email")
      .lean();

    return res.status(200).json({
      success: true,
      count: announcements.length,
      announcements
    });

  } catch (error) {
    console.error("Get global announcements error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve global announcements."
    });
  }
};


// UPDATE ANNOUNCEMENT (GLOBAL OR CLUB) AS UNI ADMIN
export const updateGlobalAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category, status } = req.body;

    const announcement = await Announcement.findOne({
      announcement_id: id
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found."
      });
    }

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

    if (status !== undefined) {
      if (!["draft", "published"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid announcement status."
        });
      }

      const wasPublished = announcement.status === "published";
      announcement.status = status;

      if (status === "published" && !announcement.publishedAt) {
        announcement.publishedAt = new Date();
      }

      if (status === "draft") {
        announcement.publishedAt = null;
      }

      await announcement.save();

      if (!wasPublished && status === "published") {
        notifyAllUsers({
          senderId: req.user.id,
          type: "ANNOUNCEMENT",
          title: "New University Announcement",
          message: announcement.title,
          link: "/announcements",
          referenceId: announcement._id,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Announcement updated successfully.",
        announcement
      });
    }

    await announcement.save();

    return res.status(200).json({
      success: true,
      message: "Announcement updated successfully.",
      announcement
    });

  } catch (error) {
    console.error("Update announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update announcement."
    });
  }
};


// DELETE ANNOUNCEMENT (GLOBAL OR CLUB) AS UNI ADMIN
export const deleteGlobalAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;

    const announcement = await Announcement.findOne({
      announcement_id: id
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found."
      });
    }

    await Promise.all([
      AnnouncementRead.deleteMany({ announcement: announcement._id }),
      Announcement.deleteOne({ _id: announcement._id }),
      ...(announcement.club_id
        ? [
            Club.updateOne(
              { club_id: announcement.club_id },
              { $pull: { announcement: announcement._id } }
            )
          ]
        : [])
    ]);

    return res.status(200).json({
      success: true,
      message: "Announcement deleted successfully."
    });

  } catch (error) {
    console.error("Delete announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete announcement."
    });
  }
};

