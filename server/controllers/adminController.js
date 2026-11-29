import User from '../models/User.js';
import { getGlobalRankStats } from '../utils/gamification.js';

export const getUserStats = async (req, res) => {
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
};