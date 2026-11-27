import Club from "../models/ClubPage.js";
import Membership from "../models/Membership.js";
import Event from "../models/Event.js";
import Announcement from "../models/Announcement.js";
import ClubPost from "../models/ClubPost.js";
import mongoose from "mongoose";

export const getAdminClub = async (req, res) => {
  try {
    const adminId = req.user.id;

    const clubs = await Club.find({
      clubadmin_id: adminId,
    })
      .populate("membership")
      .populate("event")
      .populate("announcement")
      .populate("club_post");

    return res.status(200).json({
      success: true,
      count: clubs.length,
      data: clubs,
    });
  } catch (error) {
    console.error("Error fetching admin clubs:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while retrieving clubs.",
    });
  }
};
