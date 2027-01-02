import Event from "../models/Event.js";
import EventRegister from "../models/EventRegister.js";
import getNextSequence from "../utils/generateId.js";
import Club from "../models/ClubPage.js";
import { awardXP } from "../utils/gamification.js";
import { recalculateClubGamification } from "../utils/clubGamification.js";
import { defineAbilityFor, toClubSubject, toEventSubject } from "../rbac/ability.js";
import { notifyClubMembers } from "../utils/notify.js";
import {
  CLOUDINARY_FOLDERS,
  uploadMulterFileToCloudinary,
  uploadImageValueToCloudinary,
  deleteStoredAsset,
  deleteReplacedAsset,
} from "../utils/cloudinary.js";
import {
  findEventByIdentifier,
  performEventRegistration,
} from "./eventRegisterController.js";
import { hasValidAuthToken } from "../middleware/authMiddleware.js";

// ==========================================
// 1. CREATE EVENT
// ==========================================
export const createEvent = async (req, res) => {
  try {
    const {
      club_id,
      date,
      location,
      title,
      capacity,
      status,
      type,
      custom_fields,
    } = req.body;

    const ability = req.ability || defineAbilityFor(req.user);

    let targetClub = null;
    if (club_id) {
      targetClub = await Club.findOne({ club_id });
      if (targetClub && !ability.can("createEvent", toClubSubject(targetClub))) {
        return res.status(403).json({
          success: false,
          message: "Access denied: you can only create events for a club you manage",
        });
      }
    }

    let parsedFields = [];
    if (custom_fields) {
      parsedFields =
        typeof custom_fields === "string" ? JSON.parse(custom_fields) : custom_fields;
    }

    const poster_path = req.file
      ? await uploadMulterFileToCloudinary(req.file, CLOUDINARY_FOLDERS.EVENT_POSTER)
      : await uploadImageValueToCloudinary(req.body.poster_path, CLOUDINARY_FOLDERS.EVENT_POSTER);

    const event_id = await getNextSequence("event_id", "EVT");

    const newEvent = new Event({
      event_id,
      club_id,
      createdBy: req.user.id,
      date,
      location,
      title,
      poster_path,
      capacity: Number(capacity) || 50,
      status: status || "Ongoing",
      type: type || "register",
      custom_fields: parsedFields,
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
        notifyClubMembers(club._id, {
          senderId: req.user.id,
          type: "CLUB_EVENT",
          title: `New Event: ${club.club_name}`,
          message: `${savedEvent.title}${savedEvent.location ? ` · ${savedEvent.location}` : ""}`,
          link: `/events/${savedEvent._id}`,
          referenceId: savedEvent._id,
        });
      }
    }

    return res.status(201).json({ success: true, data: savedEvent });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 2. GET ALL EVENTS
// ==========================================
export const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find()
      .populate("participants", "user_id firstName lastName email profilePhoto")
      .sort({ createdAt: -1, _id: -1 });
    return res.status(200).json({ success: true, data: events });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 3. GET SINGLE EVENT BY ID
// ==========================================
export const getEventById = async (req, res) => {
  try {
    const event = await findEventByIdentifier(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    const participantCount = Array.isArray(event.participants)
      ? event.participants.length
      : 0;

    if (!hasValidAuthToken(req)) {
      const publicEvent = event.toObject();
      delete publicEvent.createdBy;
      publicEvent.participants = [];
      publicEvent.participantCount = participantCount;
      return res.status(200).json({ success: true, data: publicEvent });
    }

    await event.populate("participants", "user_id firstName lastName email profilePhoto");
    const eventObj = event.toObject();
    eventObj.participantCount = participantCount;
    return res.status(200).json({ success: true, data: eventObj });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 4. UPDATE EVENT (Creator / Club Admin / Uni Admin)
// ==========================================
export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    const existingEvent = await findEventByIdentifier(id);
    if (!existingEvent) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const ability = req.ability || defineAbilityFor(req.user);
    if (!ability.can("update", toEventSubject(existingEvent))) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only the organizing Club Admin or University Admin can customize this event.",
      });
    }

    const previousPoster = existingEvent.poster_path;
    const posterWasUpdated = Boolean(req.file || updates.poster_path !== undefined);

    if (req.file) {
      updates.poster_path = await uploadMulterFileToCloudinary(
        req.file,
        CLOUDINARY_FOLDERS.EVENT_POSTER
      );
    } else if (updates.poster_path !== undefined) {
      updates.poster_path = await uploadImageValueToCloudinary(
        updates.poster_path,
        CLOUDINARY_FOLDERS.EVENT_POSTER
      );
    }

    if (updates.custom_fields && typeof updates.custom_fields === "string") {
      updates.custom_fields = JSON.parse(updates.custom_fields);
    }

    const updatedEvent = await Event.findByIdAndUpdate(existingEvent._id, updates, {
      new: true,
      runValidators: true,
    });

    if (posterWasUpdated) {
      await deleteReplacedAsset(previousPoster, updatedEvent.poster_path);
    }

    return res.status(200).json({ success: true, data: updatedEvent });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 5. DELETE EVENT (Creator / Club Admin / Uni Admin)
// ==========================================
export const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const existingEvent = await findEventByIdentifier(id);
    if (!existingEvent) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const ability = req.ability || defineAbilityFor(req.user);
    if (!ability.can("delete", toEventSubject(existingEvent))) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only the organizing Club Admin or University Admin can delete this event.",
      });
    }

    const registrations = await EventRegister.find({ event_id: existingEvent._id })
      .select("ticket_path")
      .lean();
    for (const reg of registrations) {
      if (reg.ticket_path) {
        await deleteStoredAsset(reg.ticket_path);
      }
    }
    await deleteStoredAsset(existingEvent.poster_path);

    await Event.findByIdAndDelete(existingEvent._id);
    await EventRegister.deleteMany({ event_id: existingEvent._id });

    if (existingEvent.club_id) {
      const club = await Club.findOneAndUpdate(
        { club_id: existingEvent.club_id },
        { $pull: { event: existingEvent._id } },
        { new: true }
      );
      if (club) {
        await recalculateClubGamification(club._id);
      }
    }

    return res
      .status(200)
      .json({ success: true, message: "Event and associated passes deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 6. EVENT GAMIFICATION & REGISTRATION COMPATIBILITY
// ==========================================
export const registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { addons } = req.body || {};
    const result = await performEventRegistration(eventId, req.user.id, addons);
    return res.status(result.status).json(result.body);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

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

    return res.status(200).json({
      success: true,
      message: reward?.skipped
        ? reward.reason
        : reward?.alreadyAwarded
        ? `XP already awarded for ${action}`
        : successMessage,
      reward,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const markEventAttendance = (req, res) =>
  handleEventXpAction(req, res, {
    action: "EVENT_ATTENDED",
    successMessage: "Event attendance recorded",
  });

export const submitEventFeedback = (req, res) =>
  handleEventXpAction(req, res, {
    action: "EVENT_FEEDBACK",
    successMessage: "Event feedback submitted",
  });

export const volunteerForEvent = (req, res) =>
  handleEventXpAction(req, res, {
    action: "VOLUNTEER",
    successMessage: "Event volunteering recorded",
  });
