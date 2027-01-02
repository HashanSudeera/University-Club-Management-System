import express from "express";
import User from "../models/User.js";
import Club from "../models/ClubPage.js";
import Event from "../models/Event.js";
import { recalculateClubGamification } from "../utils/clubGamification.js";

const router = express.Router();

// Public home page data: live stats, top 6 best clubs, and 6 latest & upcoming events (no PII)
router.get("/home", async (_req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [activeStudents, approvedClubs, completedEvents, upcomingRaw] =
      await Promise.all([
        User.countDocuments({ role: { $ne: "Uni Admin" } }),
        Club.find({ status: "approved", isVisible: { $ne: false } })
          .select(
            "club_id club_name category description logo_path banner_path status isVisible membership gamificationScore clubTier scoreBreakdown createdAt"
          )
          .lean(),
        Event.countDocuments({ status: "completed" }),
        Event.find({
          status: { $ne: "completed" },
          date: { $gte: startOfToday },
        })
          .select(
            "event_id club_id title date location poster_path capacity status type participants createdAt"
          )
          .sort({ date: 1 })
          .limit(6)
          .lean(),
      ]);

    // Fill any remaining slots up to 6 with the latest events so the 2-row showcase stays rich
    let combinedEvents = [...upcomingRaw];
    if (combinedEvents.length < 6) {
      const existingIds = combinedEvents.map((e) => e._id);
      const latestFill = await Event.find({ _id: { $nin: existingIds } })
        .select(
          "event_id club_id title date location poster_path capacity status type participants createdAt"
        )
        .sort({ date: -1, createdAt: -1 })
        .limit(6 - combinedEvents.length)
        .lean();
      combinedEvents = [...combinedEvents, ...latestFill];
    }

    const refreshedStats = await Promise.all(
      approvedClubs.map((c) => recalculateClubGamification(c._id))
    );

    const featuredClubs = approvedClubs
      .map((c, idx) => {
        const stats = refreshedStats[idx];
        return {
          _id: c._id,
          club_id: c.club_id,
          club_name: c.club_name,
          category: c.category,
          description: c.description || "",
          logo_path: c.logo_path || "",
          banner_path: c.banner_path || "",
          status: c.status,
          clubTier: stats?.clubTier ?? c.clubTier ?? "Bronze Club",
          gamificationScore:
            stats?.gamificationScore ?? c.gamificationScore ?? 0,
          memberCount: Array.isArray(c.membership) ? c.membership.length : 0,
        };
      })
      .sort(
        (a, b) =>
          (b.gamificationScore || 0) - (a.gamificationScore || 0) ||
          (b.memberCount || 0) - (a.memberCount || 0) ||
          String(a.club_name || "").localeCompare(String(b.club_name || ""))
      )
      .slice(0, 6);

    const clubLookupIds = [
      ...new Set(combinedEvents.map((e) => e.club_id).filter(Boolean)),
    ];
    const eventClubs = clubLookupIds.length
      ? await Club.find({ club_id: { $in: clubLookupIds } })
          .select("club_id club_name logo_path category")
          .lean()
      : [];
    const clubMap = new Map(eventClubs.map((c) => [c.club_id, c]));

    const upcomingEvents = combinedEvents.map((e) => {
      const host = clubMap.get(e.club_id);
      const isUpcoming =
        String(e.status || "").toLowerCase() !== "completed" &&
        e.date &&
        new Date(e.date) >= startOfToday;
      return {
        _id: e._id,
        event_id: e.event_id,
        club_id: e.club_id,
        clubName: host?.club_name || e.club_id || "University Club",
        clubLogo: host?.logo_path || "",
        clubCategory: host?.category || "",
        title: e.title,
        date: e.date,
        location: e.location || "Campus Venue",
        poster_path: e.poster_path || "",
        capacity: e.capacity || 0,
        participantCount: Array.isArray(e.participants)
          ? e.participants.length
          : 0,
        status: e.status || "Ongoing",
        type: e.type || "register",
        isUpcoming: Boolean(isUpcoming),
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          activeStudents,
          registeredClubs: approvedClubs.length,
          completedEvents,
        },
        featuredClubs,
        upcomingEvents,
      },
    });
  } catch (error) {
    console.error("Error loading public home data:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load home page data",
    });
  }
});

export default router;
