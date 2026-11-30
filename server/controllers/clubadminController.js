import Club from "../models/ClubPage.js";
import Membership from "../models/Membership.js"; 
import Event from "../models/Event.js"; 
import Announcement from "../models/Announcement.js"; 
import ClubPost from "../models/ClubPost.js"; 
import mongoose from 'mongoose';
import { recalculateClubGamification } from "../utils/clubGamification.js";

import { ROLES } from "../rbac/ability.js";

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