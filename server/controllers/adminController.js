import User from '../models/User.js'; 
import Club from "../models/ClubPage.js";

export const getUserStats = async (req, res) => {
    try {
        // count without University Admin
        const totalUsers = await User.countDocuments({ role: { $ne: 'Uni Admin' } });
        
        // Club Admins & embers count
        const clubAdmins = await User.countDocuments({ role: 'Club Admin' });
        const clubMembers = await User.countDocuments({ role: 'Club Member' });

        res.status(200).json({
            success: true,
            data: {
                totalUsers,
                clubAdmins,
                clubMembers
            }
        });
    } catch (error) {
        console.error("Error fetching user stats:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

export const getPendingClubRequests = async (req, res) => {
  try {
    const clubs = await Club.find({ status: "pending" })
      .populate("createdBy", "firstName lastName email");

    return res.status(200).json({
      success: true,
      count: clubs.length,
      data: clubs
    });

  } catch (error) {
    console.error("Error fetching pending clubs:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

export const getClubRequestDetails = async (req, res) => {
  try {
    const { clubId } = req.params;

    const club = await Club.findById(clubId)
      .populate("createdBy", "firstName lastName email");

    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: club
    });

  } catch (error) {
    console.error("Error fetching club details:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

