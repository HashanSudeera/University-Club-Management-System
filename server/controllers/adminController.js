import mongoose from "mongoose";
import User from "../models/User.js";
import Club from "../models/ClubPage.js";
import Membership from "../models/Membership.js";
import ClubPost from "../models/ClubPost.js";
import Announcement from "../models/Announcement.js";
import { getGlobalRankStats } from "../utils/gamification.js";

// Get User Statistics
export const getUserStats = async (req, res) => {
  try {
    // Count without University Admin
    const totalUsers = await User.countDocuments({
      role: { $ne: "Uni Admin" },
    });

    const clubAdmins = await User.countDocuments({
      role: "Club Admin",
    });

    const clubMembers = await User.countDocuments({
      role: "Club Member",
    });

    const rankStats = await getGlobalRankStats();

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        clubAdmins,
        clubMembers,
        rankStats,
      },
    });
  } catch (error) {
    console.error("Error fetching user stats:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Get All Pending Club Requests
export const getPendingClubRequests = async (req, res) => {
  try {
    const clubs = await Club.find({ status: "pending" })
      .populate("createdBy", "firstName lastName email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: clubs.length,
      data: clubs,
    });
  } catch (error) {
    console.error("Error fetching pending clubs:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Get Single Club Request Details
export const getClubRequestDetails = async (req, res) => {
  try {
    const { clubId } = req.params;

    const club = await Club.findById(clubId).populate(
      "createdBy",
      "firstName lastName email"
    );

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: club,
    });
  } catch (error) {
    console.error("Error fetching club details:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Approve Club Request
export const approveClubRequest = async (req, res) => {
  try {
    const { clubId } = req.params;

    const club = await Club.findOneAndUpdate(
      {
        _id: clubId,
        status: "pending",
      },
      {
        $set: { status: "approved", isVisible: true },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Pending club request not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Club approved successfully",
      data: club,
    });
  } catch (error) {
    console.error("Error approving club:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Reject Club Request
export const rejectClubRequest = async (req, res) => {
  try {
    const { clubId } = req.params;

    const club = await Club.findOneAndUpdate(
      {
        _id: clubId,
        status: "pending",
      },
      {
        $set: { status: "rejected" },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Pending club request not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Club rejected successfully",
      data: club,
    });
  } catch (error) {
    console.error("Error rejecting club:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Get all clubs for University Admin management (including hidden, pending, rejected)
export const getAllClubsForAdmin = async (req, res) => {
  try {
    const clubs = await Club.find()
      .populate("createdBy", "firstName lastName email user_id")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: clubs.length,
      data: clubs,
    });
  } catch (error) {
    console.error("Error fetching clubs for admin:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching clubs",
    });
  }
};

// Toggle or set club visibility (University Admin only)
export const toggleClubVisibility = async (req, res) => {
  try {
    const { clubId } = req.params;
    const query = mongoose.Types.ObjectId.isValid(clubId)
      ? { _id: clubId }
      : { club_id: clubId };

    const club = await Club.findOne(query);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found",
      });
    }

    const nextVisible =
      typeof req.body?.isVisible === "boolean"
        ? req.body.isVisible
        : club.isVisible === false;

    club.isVisible = nextVisible;
    await club.save();

    return res.status(200).json({
      success: true,
      message: nextVisible
        ? `${club.club_name} is now visible to students.`
        : `${club.club_name} is now hidden from students.`,
      data: club,
    });
  } catch (error) {
    console.error("Error toggling club visibility:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating club visibility",
    });
  }
};

// Permanently delete a club and clean up related records (University Admin only)
export const deleteClubByAdmin = async (req, res) => {
  try {
    const { clubId } = req.params;
    const query = mongoose.Types.ObjectId.isValid(clubId)
      ? { _id: clubId }
      : { club_id: clubId };

    const club = await Club.findOne(query);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found",
      });
    }

    const clubName = club.club_name;

    await Promise.all([
      Membership.deleteMany({ club_id: club._id }),
      club.club_post?.length
        ? ClubPost.deleteMany({ _id: { $in: club.club_post } })
        : Promise.resolve(),
      club.announcement?.length
        ? Announcement.deleteMany({ _id: { $in: club.announcement } })
        : Promise.resolve(),
      User.updateMany({ clubs: club._id }, { $pull: { clubs: club._id } }),
    ]);

    await Club.findByIdAndDelete(club._id);

    return res.status(200).json({
      success: true,
      message: `${clubName} has been permanently deleted.`,
      deletedId: String(club._id),
    });
  } catch (error) {
    console.error("Error deleting club:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting club",
    });
  }
};
