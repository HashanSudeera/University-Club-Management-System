import Club from "../models/ClubPage.js";
import User from "../models/User.js";
import Membership from "../models/Membership.js";
import getNextSequence from "../utils/generateId.js";

// ==========================================
// 1. GET LOGGED-IN USER'S JOINED CLUBS
// ==========================================
export const getMyJoinedClubs = async (req, res) => {
  try {
    const userId = req.user.id;

    // A. Check User.clubs
    const user = await User.findById(userId).populate("clubs");
    const userClubs = user?.clubs || [];

    // B. Check Membership collection
    const memberships = await Membership.find({ user_id: userId }).populate("club_id");
    const memberClubs = memberships.map((m) => m.club_id).filter(Boolean);

    // C. If Admin, also include clubs they manage/created
    const adminClubs = await Club.find({
      $or: [{ createdBy: userId }, { clubadmin_id: user?.user_id }],
    });

    // D. Merge unique clubs by ID
    const clubMap = new Map();
    [...userClubs, ...memberClubs, ...adminClubs].forEach((club) => {
      if (club && club._id) {
        clubMap.set(club._id.toString(), club);
      }
    });

    const clubs = Array.from(clubMap.values());
    return res.status(200).json({ success: true, data: clubs });
  } catch (error) {
    console.error("Error fetching joined clubs:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 2. CREATE NEW CLUB
// ==========================================
export const createClub = async (req, res) => {
  try {
    const { club_name, category, description, logo_path, banner_path } = req.body;

    if (!club_name || !category) {
      return res.status(400).json({
        success: false,
        message: "Club name and category are required",
      });
    }

    const clubId = await getNextSequence("club_id", "CLB");

    const club = await Club.create({
      club_id: clubId,
      club_name,
      category,
      description,
      logo_path,
      banner_path,
      createdBy: req.user.id,
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Club created successfully and sent for approval",
      data: club,
    });
  } catch (error) {
    console.error("Error creating club:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};