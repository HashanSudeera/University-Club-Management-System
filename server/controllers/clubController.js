import Club from "../models/ClubPage.js";
import Membership from "../models/Membership.js";
import getNextSequence from "../utils/generateId.js";

export const createClub = async (req, res) => {
  try {
    const { club_name, category, description, logo_path, banner_path } =
      req.body;

    if (!club_name || !category) {
      return res.status(400).json({
        success: false,
        message: "Club name and category are required",
      });
    }

    const adminId = req.user.id;

    // Check whether the admin already has a club
    const existingClub = await Club.findOne({
      clubadmin_id: adminId,
    });

    if (existingClub) {
      return res.status(409).json({
        success: false,
        message: "You have already created a club.",
      });
    }

    const clubId = await getNextSequence("club_id", "CLB");
    const membershipId = await getNextSequence("membership_id", "MEM");

    const club = await Club.create({
      club_id: clubId,
      club_name,
      category,
      description,
      logo_path,
      banner_path,
      createdBy: adminId,
      clubadmin_id: adminId,
      status: "pending",
    });

    // Automatically add the Club Admin as a member
    const membership = await Membership.create({
      membership_id: membershipId,
      user_id: adminId,
      club_id: club._id,
      club_role: "Member",
    });

    club.membership.push(membership._id);
    await club.save();

    return res.status(201).json({
      success: true,
      message: "Club created successfully and sent for approval.",
      data: club,
    });
  } catch (error) {
    console.error("Error creating club:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating club",
    });
  }
};

// Resubmit a rejected club
export const resubmitClub = async (req, res) => {
  try {
    const { clubId } = req.params;

    const { club_name, category, description, logo_path, banner_path } =
      req.body;

    // Validate required fields
    if (!club_name || !category) {
      return res.status(400).json({
        success: false,
        message: "Club name and category are required",
      });
    }

    // Find rejected club belonging to logged-in admin
    const club = await Club.findOne({
      _id: clubId,
      clubadmin_id: req.user.id,
      status: "rejected",
    });

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Rejected club not found or you are not authorized.",
      });
    }

    // Update club details and send for approval again
    club.club_name = club_name;
    club.category = category;
    club.description = description;
    club.logo_path = logo_path;
    club.banner_path = banner_path;
    club.status = "pending";

    await club.save();

    return res.status(200).json({
      success: true,
      message: "Club updated and resubmitted for approval successfully.",
      data: club,
    });
  } catch (error) {
    console.error("Error resubmitting club:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while resubmitting club",
    });
  }
};

// Get all approved clubs for Explore Page
export const getExploreClubs = async (req, res) => {
  try {
    const clubs = await Club.find({ status: "approved" }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: clubs.length,
      data: clubs,
    });
  } catch (error) {
    console.error("Error fetching explore clubs:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve clubs.",
    });
  }
};
