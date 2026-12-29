import User from "../models/User.js";
import Club from "../models/ClubPage.js";
import { getGlobalRankStats } from '../utils/gamification.js';

// Get User Statistics
export const getUserStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({
      role: { $ne: "Uni Admin" },
    });

    const clubAdmins = await User.countDocuments({
      role: "Club Admin",
    });

    const clubMembers = await User.countDocuments({
      role: "Club Member",
    });

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        clubAdmins,
        clubMembers,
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
      "firstName lastName email",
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
        $set: { status: "approved" },
      },
      {
        new: true,
        runValidators: true,
      },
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
      },
    );

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Pending club request not found",
      });
    try {
        // count without University Admin
        const totalUsers = await User.countDocuments({ role: { $ne: 'Uni Admin' } });
        
        // Club Admins & embers count
        const clubAdmins = await User.countDocuments({ role: 'Club Admin' });
        const clubMembers = await User.countDocuments({ role: 'Club Member' });
        const rankStats = await getGlobalRankStats();

        res.status(200).json({
            success: true,
            data: {
                totalUsers,
                clubAdmins,
                clubMembers,
                rankStats
            }
        });
    } catch (error) {
        console.error("Error fetching user stats:", error);
        res.status(500).json({ success: false, message: "Server error" });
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
