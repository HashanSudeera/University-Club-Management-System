import mongoose from "mongoose";
import EventRegister from "../models/EventRegister.js";
import Event from "../models/Event.js";
import getNextSequence from "../utils/generateId.js";
import User from "../models/User.js";
import generateTicket from "../utils/generateTicket.js";

export const registerForEvent = async (req, res) => {
  try {
    const { event_id, addons } = req.body;
    const user_id = req.user.id;

    // Verify the event exists
    const existingEvent = await Event.findOne({ event_id });
    if (!existingEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Prevent duplicate registration
    const existingRegistration = await EventRegister.findOne({
      user_id,
      event_id: existingEvent._id,
    });

  const currentCount = (existingEvent.participants ?? []).length;
  if (
    typeof existingEvent.capacity === "number" &&
    existingEvent.capacity > 0 &&
    currentCount >= existingEvent.capacity
  ) {
    return {
      status: 400,
      body: { success: false, message: "Event registration is full" },
    };
  }

    // Capacity check
    const currentCount = (existingEvent.participants ?? []).length;
    if (currentCount >= existingEvent.capacity) {
      return res.status(400).json({
        success: false,
        message: "Event registration is full",
      });
    }

    // Generate unique registration ID using Counter
    const eventReg_id = await getNextSequence("eventReg_id", "REG");

    // Save registration
    const newRegistration = new EventRegister({
      eventReg_id,
      user_id,
      event_id: existingEvent._id,
      addons: addons || {},
    });
    await newRegistration.save();
        await newRegistration.save();

    // Get user details for ticket
    const user = await User.findById(user_id);
    const userName = `${user.firstName} ${user.lastName}`;

    // Generate QR ticket
    const ticket_path = await generateTicket({
      eventReg_id,
      userName,
      eventTitle: existingEvent.title,
      eventDate: existingEvent.date,
      eventLocation: existingEvent.location || "TBA",
    });

    // Save ticket path to registration
    newRegistration.ticket_path = ticket_path;
    await newRegistration.save();

    // Atomically add participant to event

    // Atomically add participant to event
    await Event.findByIdAndUpdate(
      existingEvent._id,
      { $addToSet: { participants: user_id } },
      { new: true }
    );

  return {
    status: 201,
    body: {
      success: true,
      message: "Successfully registered for the event",
      data: newRegistration,
      reward,
    },
  };
};

export const registerForEvent = async (req, res) => {
  try {
    const { event_id, addons } = req.body || {};
    const eventIdentifier = req.params.eventId || event_id;

    if (!eventIdentifier) {
      return res.status(400).json({
        success: false,
        message: "Event ID is required",
      });
    }

    const result = await performEventRegistration(eventIdentifier, req.user.id, addons);
    return res.status(result.status).json(result.body);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// Get all participants registered for an event (Creator Club Admin only)
export const getEventParticipants = async (req, res) => {
  try {
    const { eventId } = req.params;
    const user_id = req.user.id;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // Only the creator Club Admin can view participants
    if (event.createdBy && event.createdBy.toString() !== user_id) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only the Club Admin who created this event can view participants.",
      });
    }

    const participants = await EventRegister.find({ event_id: eventId })
      .populate("user_id", "firstName lastName email academicYear address")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: participants.length,
      data: participants,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all registrations for logged-in user
export const getMyRegistrations = async (req, res) => {
  try {
    const user_id = req.user.id;
    const registrations = await EventRegister.find({ user_id }).populate("event_id");
    return res.status(200).json({ success: true, data: registrations });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Cancel a registration
export const cancelRegistration = async (req, res) => {
  try {
    const { regId } = req.params;
    const registration = await EventRegister.findById(regId);
    if (!registration) {
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    // Only the student who booked it (or an Admin) can cancel
    const isOwner = registration.user_id.toString() === req.user.id;
    const isAdmin = req.user.role === 'Club Admin' || req.user.role === 'Uni Admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: "Access denied: You can only cancel your own registrations." });
    }

    await Event.findByIdAndUpdate(
      registration.event_id,
      { $pull: { participants: registration.user_id } }
    );

    await EventRegister.findByIdAndDelete(regId);

    return res.status(200).json({ success: true, message: "Registration cancelled successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 5. LIVE QR VERIFICATION & CHECK-IN CONTROLLER
// ==========================================
export const verifyAndCheckIn = async (req, res) => {
  try {
    const { qrData, eventId } = req.body;

    if (!qrData) {
      return res.status(400).json({ success: false, message: "No QR code detected" });
    }

    // Extract regId from raw string or JSON payload
    let regId = qrData;
    try {
      const parsed = JSON.parse(qrData);
      if (parsed.regId) regId = parsed.regId;
    } catch {
      // Raw string format
    }

    regId = String(regId).trim().replace(/^#/, '');

    // Lookup registration with populated event and user details
    const registration = await EventRegister.findOne({ eventReg_id: regId })
      .populate("user_id", "firstName lastName email studentId")
      .populate("event_id");

    if (!registration) {
      return res.status(404).json({
        success: false,
        status: "INVALID",
        message: "Invalid Pass: Registration not found in database.",
      });
    }

    // 🔒 1. EVENT MISMATCH CHECK (Stops wrong-event check-in BEFORE marking checkedIn)
    if (eventId) {
      const orConditions = [{ event_id: eventId }];
      if (mongoose.isValidObjectId(eventId)) {
        orConditions.push({ _id: eventId });
      }
      const targetEvent = await Event.findOne({ $or: orConditions });

      const registeredEventId = registration.event_id?._id || registration.event_id;
      if (targetEvent && registeredEventId && registeredEventId.toString() !== targetEvent._id.toString()) {
        const ticketEventTitle = registration.event_id?.title || "another event";
        return res.status(400).json({
          success: false,
          status: "WRONG_EVENT",
          message: `WRONG EVENT! This pass is registered for "${ticketEventTitle}", NOT for "${targetEvent.title}".`,
          registration,
        });
      }
    }

    // 🔒 2. ANTI-FRAUD DUPLICATE CHECK: Deny if already checked in
    if (registration.checkedIn) {
      const timeStr = registration.checkedInAt 
        ? new Date(registration.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
        : 'earlier';
      return res.status(409).json({
        success: false,
        status: "DUPLICATE",
        message: `DUPLICATE TICKET! Already used at ${timeStr} by ${registration.user_id?.firstName || 'Student'}. Multiple entries forbidden!`,
        registration,
      });
    }

    // ✅ 3. APPROVE FIRST-TIME ENTRY & SAVE
    registration.checkedIn = true;
    registration.checkedInAt = new Date();
    await registration.save();

    return res.status(200).json({
      success: true,
      status: "APPROVED",
      message: `Access Granted! Welcome, ${registration.user_id?.firstName || 'Student'}!`,
      registration,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
// ==========================================
// 6. MANUAL CHECK-IN TOGGLE (TABLE CHECKBOX)
// ==========================================
export const toggleCheckInManual = async (req, res) => {
  try {
    const { id } = req.params;
    const registration = await EventRegister.findById(id)
      .populate("user_id", "firstName lastName email studentId");

    if (!registration) {
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    registration.checkedIn = !registration.checkedIn;
    registration.checkedInAt = registration.checkedIn ? new Date() : null;
    await registration.save();

    return res.status(200).json({
      success: true,
      message: registration.checkedIn ? "Attendee marked as checked in" : "Check-in reversed",
      registration,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
