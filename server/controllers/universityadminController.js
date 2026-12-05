import Announcement from "../models/Announcement.js";
import getNextSequence from "../utils/generateId.js";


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


// UPDATE GLOBAL ANNOUNCEMENT
export const updateGlobalAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category, status } = req.body;

    const announcement = await Announcement.findOne({
      announcement_id: id,
      announcement_type: "global"
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Global announcement not found."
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

      announcement.status = status;

      if (status === "published" && !announcement.publishedAt) {
        announcement.publishedAt = new Date();
      }

      if (status === "draft") {
        announcement.publishedAt = null;
      }
    }

    await announcement.save();

    return res.status(200).json({
      success: true,
      message: "Global announcement updated successfully.",
      announcement
    });

  } catch (error) {
    console.error("Update global announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update global announcement."
    });
  }
};


// DELETE PUBLISHED GLOBAL ANNOUNCEMENT
export const deleteGlobalAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;

    const announcement = await Announcement.findOne({
      announcement_id: id,
      announcement_type: "global",
      status: "published"
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Published global announcement not found."
      });
    }

    await Announcement.deleteOne({
      _id: announcement._id
    });

    return res.status(200).json({
      success: true,
      message: "Global announcement deleted successfully."
    });

  } catch (error) {
    console.error("Delete global announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete global announcement."
    });
  }
};

