import Event from "../models/Event.js";
import EventRegister from "../models/EventRegister.js";
import getNextSequence from "../utils/generateId.js";
import Club from "../models/ClubPage.js";
import { awardXP } from "../utils/gamification.js";
import { recalculateClubGamification } from "../utils/clubGamification.js";
import { defineAbilityFor, toClubSubject } from "../rbac/ability.js";
import {
  findEventByIdentifier,
  performEventRegistration,
} from "./eventRegisterController.js";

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
      custom_fields 
    } = req.body;

    // Parse custom_fields if sent as JSON string from FormData
    let parsedFields = [];
    if (custom_fields) {
      parsedFields = typeof custom_fields === 'string' 
        ? JSON.parse(custom_fields) 
        : custom_fields;
    }

    // Handle poster file upload or fallback to body path
    const poster_path = req.file 
      ? `/uploads/events/${req.file.filename}` 
      : req.body.poster_path;

    // Auto-generate sequential event ID (EVT-0001, EVT-0002, etc.)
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
    const events = await Event.find().populate("participants");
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
    return res.status(200).json({ success: true, data: event });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 4. UPDATE EVENT (Creator Club Admin Only)
// ==========================================
export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    const existingEvent = await Event.findById(id);
    if (!existingEvent) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // 🔒 Security: Only the admin who created this event can customize it
    if (existingEvent.createdBy && existingEvent.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only the Club Admin who created this event can customize it.",
      });
    }

    if (req.file) {
      updates.poster_path = `/uploads/events/${req.file.filename}`;
    }

    if (updates.custom_fields && typeof updates.custom_fields === 'string') {
      updates.custom_fields = JSON.parse(updates.custom_fields);
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    );

    return res.status(200).json({ success: true, data: updatedEvent });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 5. DELETE EVENT (Creator Club Admin Only)
// ==========================================
export const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const existingEvent = await Event.findById(id);
    if (!existingEvent) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // Security: Only the admin who created this event can delete it
    if (existingEvent.createdBy && existingEvent.createdBy.toString() !== req.user.id && req.user.role !== "Uni Admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only the Club Admin who created this event can delete it.",
      });
    }

    await Event.findByIdAndDelete(id);

    // Clean up all registrations associated with this event
    await EventRegister.deleteMany({ event_id: id });

    return res.status(200).json({ success: true, message: "Event and associated passes deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 6. LEGACY ROUTE EXPORT COMPATIBILITY
// ==========================================
export const registerForEvent = async (req, res) => {
  return res.status(301).json({ 
    message: "Please use /api/eventRegisters/register" 
  });
};
