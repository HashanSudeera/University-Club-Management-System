import Event from "../models/Event.js";
import Club from "../models/ClubPage.js";
import { awardXP } from "../utils/gamification.js";
import { recalculateClubGamification } from "../utils/clubGamification.js";
import { defineAbilityFor, toClubSubject } from "../rbac/ability.js";
import {
  findEventByIdentifier,
  performEventRegistration,
} from "./eventRegisterController.js";

// Create Event
export const createEvent = async (req, res) => {
  try {
    const { club_id, event_id, date, location, title, poster_path, capacity, status, type } =
      req.body || {};

    let targetClub = null;
    if (club_id) {
      targetClub = await Club.findOne({ club_id });
      if (targetClub) {
        const ability = req.ability || defineAbilityFor(req.user);
        if (!ability.can("createEvent", toClubSubject(targetClub))) {
          return res.status(403).json({
            success: false,
            message: "Access denied: you can only create events for your own club",
          });
        }
      }
    }

    const newEvent = new Event({
      ...(event_id && { event_id }),
      club_id,
      date,
      location,
      title,
      poster_path,
      capacity,
      status,
      type,
    });

    const savedEvent = await newEvent.save();

    if (savedEvent.club_id) {
      const club = await Club.findOneAndUpdate(
        { club_id: savedEvent.club_id },
        { $addToSet: { event: savedEvent._id } },
        { new: true }
      );
      if (club) {
        await recalculateClubGamification(club._id);
      }
    }

    res.status(201).json({ success: true, data: savedEvent });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get All Events
export const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find().populate("participants", "user_id firstName lastName email");
    res.status(200).json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Single Event by ID
export const getEventById = async (req, res) => {
  try {
    const event = await findEventByIdentifier(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    await event.populate("participants", "user_id firstName lastName email");
    res.status(200).json({ success: true, data: event });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Register for Event (awards EARLY_RSVP XP)
export const registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { addons } = req.body || {};
    const result = await performEventRegistration(eventId, req.user.id, addons);
    return res.status(result.status).json(result.body);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Shared helper to award event-based XP actions
const handleEventXpAction = async (req, res, { action, successMessage }) => {
  try {
    const event = await findEventByIdentifier(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const targetUserId = req.body?.userId || req.user.id;
    const club = event.club_id
      ? await Club.findOne({ club_id: event.club_id }).select("_id")
      : null;

    const reward = await awardXP(targetUserId, club?._id, action, event._id);

    res.status(200).json({
      success: true,
      message: reward?.skipped
        ? reward.reason
        : reward?.alreadyAwarded
        ? `XP already awarded for ${action}`
        : successMessage,
      reward,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Check-in / Attendance -> +50 XP
export const markEventAttendance = (req, res) =>
  handleEventXpAction(req, res, {
    action: "EVENT_ATTENDED",
    successMessage: "Event attendance recorded",
  });

// Submit Feedback -> +15 XP
export const submitEventFeedback = (req, res) =>
  handleEventXpAction(req, res, {
    action: "EVENT_FEEDBACK",
    successMessage: "Event feedback submitted",
  });

// Volunteer for Event -> +100 XP
export const volunteerForEvent = (req, res) =>
  handleEventXpAction(req, res, {
    action: "VOLUNTEER",
    successMessage: "Volunteering recorded",
  });
