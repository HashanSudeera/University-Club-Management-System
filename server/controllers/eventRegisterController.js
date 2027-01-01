import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import EventRegister from "../models/EventRegister.js";
import Event from "../models/Event.js";
import Club from "../models/ClubPage.js";
import getNextSequence from "../utils/generateId.js";
import User from "../models/User.js";
import generateTicket from "../utils/generateTicket.js";
import { awardXP } from "../utils/gamification.js";
import { deleteFromCloudinary, isCloudinaryUrl } from "../utils/cloudinary.js";
import {
  defineAbilityFor,
  toEventSubject,
  toEventRegistrationSubject,
} from "../rbac/ability.js";

export const findEventByIdentifier = async (identifier) => {
  if (!identifier) return null;
  const query = mongoose.Types.ObjectId.isValid(identifier)
    ? { _id: identifier }
    : { event_id: identifier };
  return Event.findOne(query);
};

export const performEventRegistration = async (
  eventIdentifier,
  userId,
  addons = {},
  participationRole = "Normal Member",
  crewTitle = ""
) => {
  const existingEvent = await findEventByIdentifier(eventIdentifier);
  if (!existingEvent) {
    return { status: 404, body: { success: false, message: "Event not found" } };
  }

  const existingRegistration = await EventRegister.findOne({
    user_id: userId,
    event_id: existingEvent._id,
  });

  if (existingRegistration) {
    return {
      status: 400,
      body: { success: false, message: "You have already registered for this event" },
    };
  }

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

  const eventReg_id = await getNextSequence("eventReg_id", "REG");

  // Always enforce pending status for Organizing Crew applications (requires Club Admin approval)
  const normalizedRole =
    participationRole === "Organizing Crew" ? "Organizing Crew" : "Normal Member";
  const initialCrewStatus =
    normalizedRole === "Organizing Crew" ? "pending" : "none";
  const sanitizedCrewTitle =
    normalizedRole === "Organizing Crew"
      ? String(crewTitle || "").trim().slice(0, 60)
      : "";

  const newRegistration = new EventRegister({
    eventReg_id,
    user_id: userId,
    event_id: existingEvent._id,
    addons: addons || {},
    participationRole: normalizedRole,
    crewStatus: initialCrewStatus,
    crewTitle: sanitizedCrewTitle,
  });

  const user = await User.findById(userId).select("firstName lastName").lean();
  const userName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "Member";

  const ticket_path = await generateTicket({
    eventReg_id,
    userName,
    eventTitle: existingEvent.title,
    eventDate: existingEvent.date,
    eventLocation: existingEvent.location || "TBA",
  });

  newRegistration.ticket_path = ticket_path;
  await newRegistration.save();

  await Event.findByIdAndUpdate(
    existingEvent._id,
    { $addToSet: { participants: userId } },
    { new: true }
  );

  const club = existingEvent.club_id
    ? await Club.findOne({ club_id: existingEvent.club_id }).select("_id").lean()
    : null;

  const reward = await awardXP(userId, club?._id, "EARLY_RSVP", existingEvent._id);

  return {
    status: 201,
    body: {
      success: true,
      message: "Successfully registered for the event",
      data: newRegistration,
      ticket: newRegistration.ticket_path,
      reward,
    },
  };
};

export const registerForEvent = async (req, res) => {
  try {
    const { event_id, addons, participationRole, crewTitle } = req.body || {};
    const eventIdentifier = req.params.eventId || event_id;

    if (!eventIdentifier) {
      return res.status(400).json({
        success: false,
        message: "Event ID is required",
      });
    }

    const result = await performEventRegistration(
      eventIdentifier,
      req.user.id,
      addons,
      participationRole,
      crewTitle
    );
    return res.status(result.status).json(result.body);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all participants registered for an event (Event Manager / Club Admin / Uni Admin)
export const getEventParticipants = async (req, res) => {
  try {
    const { eventId } = req.params;
    const event = await findEventByIdentifier(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const ability = req.ability || defineAbilityFor(req.user);
    if (!ability.can("manageParticipants", toEventSubject(event))) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only the organizing Club Admin or University Admin can view participants.",
      });
    }

    const participants = await EventRegister.find({ event_id: event._id })
      .populate("user_id", "firstName lastName email academicYear address profilePhoto")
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
    const registrations = await EventRegister.find({ user_id })
      .populate("event_id")
      .sort({ createdAt: -1 });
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

    const event = await Event.findById(registration.event_id).lean();
    const ability = req.ability || defineAbilityFor(req.user);
    if (!ability.can("cancel", toEventRegistrationSubject(registration, event))) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You can only cancel your own registrations.",
      });
    }

    await Event.findByIdAndUpdate(
      registration.event_id,
      { $pull: { participants: registration.user_id } }
    );

    if (registration.ticket_path) {
      if (isCloudinaryUrl(registration.ticket_path)) {
        await deleteFromCloudinary(registration.ticket_path);
      } else {
        const fileName = path.basename(registration.ticket_path);
        const filePath = path.join(process.cwd(), "tickets", fileName);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    }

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

    let regId = qrData;
    try {
      const parsed = JSON.parse(qrData);
      if (parsed.regId) regId = parsed.regId;
    } catch {
      // Raw string format
    }

    regId = String(regId).trim().replace(/^#/, "");

    const registration = await EventRegister.findOne({ eventReg_id: regId })
      .populate("user_id", "firstName lastName email studentId profilePhoto")
      .populate("event_id");

    if (!registration) {
      return res.status(404).json({
        success: false,
        status: "INVALID",
        message: "Invalid Pass: Registration not found in database.",
      });
    }

    const eventForCheck = registration.event_id;
    const ability = req.ability || defineAbilityFor(req.user);
    if (eventForCheck && !ability.can("checkIn", toEventSubject(eventForCheck))) {
      return res.status(403).json({
        success: false,
        status: "FORBIDDEN",
        message: "Access denied: You cannot check in participants for this event.",
      });
    }

    // 1. EVENT MISMATCH CHECK
    if (eventId) {
      const targetEvent = await findEventByIdentifier(eventId);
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

    // 2. ANTI-FRAUD DUPLICATE CHECK
    if (registration.checkedIn) {
      const timeStr = registration.checkedInAt
        ? new Date(registration.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "earlier";
      return res.status(409).json({
        success: false,
        status: "DUPLICATE",
        message: `DUPLICATE TICKET! Already used at ${timeStr} by ${registration.user_id?.firstName || "Student"}. Multiple entries forbidden!`,
        registration,
      });
    }

    // 3. APPROVE FIRST-TIME ENTRY & AWARD ATTENDANCE XP
    registration.checkedIn = true;
    registration.checkedInAt = new Date();
    await registration.save();

    if (eventForCheck) {
      const club = eventForCheck.club_id
        ? await Club.findOne({ club_id: eventForCheck.club_id }).select("_id").lean()
        : null;
      await awardXP(
        registration.user_id?._id || registration.user_id,
        club?._id,
        "EVENT_ATTENDED",
        eventForCheck._id
      );
    }

    return res.status(200).json({
      success: true,
      status: "APPROVED",
      message: `Access Granted! Welcome, ${registration.user_id?.firstName || "Student"}!`,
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
      .populate("user_id", "firstName lastName email studentId profilePhoto")
      .populate("event_id");

    if (!registration) {
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    const eventForCheck = registration.event_id;
    const ability = req.ability || defineAbilityFor(req.user);
    if (eventForCheck && !ability.can("checkIn", toEventSubject(eventForCheck))) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You cannot modify attendance for this event.",
      });
    }

    registration.checkedIn = !registration.checkedIn;
    registration.checkedInAt = registration.checkedIn ? new Date() : null;
    await registration.save();

    if (registration.checkedIn && eventForCheck) {
      const club = eventForCheck.club_id
        ? await Club.findOne({ club_id: eventForCheck.club_id }).select("_id").lean()
        : null;
      await awardXP(
        registration.user_id?._id || registration.user_id,
        club?._id,
        "EVENT_ATTENDED",
        eventForCheck._id
      );
    }

    return res.status(200).json({
      success: true,
      message: registration.checkedIn ? "Attendee marked as checked in" : "Check-in reversed",
      registration,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 7. APPROVE OR REJECT ORGANIZING CREW (CLUB ADMIN ONLY)
// ==========================================
export const updateCrewApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { crewStatus, crewTitle } = req.body || {};

    if (!["approved", "rejected", "pending"].includes(crewStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crew status. Must be 'approved', 'rejected', or 'pending'.",
      });
    }

    const registration = await EventRegister.findById(id)
      .populate("user_id", "firstName lastName email academicYear address profilePhoto")
      .populate("event_id");

    if (!registration) {
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    const eventForCheck = registration.event_id;
    const ability = req.ability || defineAbilityFor(req.user);
    if (eventForCheck && !ability.can("manageParticipants", toEventSubject(eventForCheck))) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only the organizing Club Admin or University Admin can approve committee members.",
      });
    }

    registration.participationRole = "Organizing Crew";
    registration.crewStatus = crewStatus;
    if (typeof crewTitle === "string") {
      registration.crewTitle = crewTitle.trim().slice(0, 60);
    }

    await registration.save();

    return res.status(200).json({
      success: true,
      message:
        crewStatus === "approved"
          ? `${registration.user_id?.firstName || "Member"} approved for the Organizing Committee!`
          : crewStatus === "rejected"
          ? "Organizing Crew request declined."
          : "Crew status reset to pending.",
      registration,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// 8. GET APPROVED ORGANIZING COMMITTEE (ALL MEMBERS)
// ==========================================
export const getOrganizingCommittee = async (req, res) => {
  try {
    const { eventId } = req.params;
    const event = await findEventByIdentifier(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // Only return Club Admin-approved committee members with safe public fields
    const committee = await EventRegister.find({
      event_id: event._id,
      participationRole: "Organizing Crew",
      crewStatus: "approved",
    })
      .populate("user_id", "firstName lastName academicYear profilePhoto")
      .select("eventReg_id user_id participationRole crewStatus crewTitle createdAt")
      .sort({ updatedAt: 1 });

    return res.status(200).json({
      success: true,
      count: committee.length,
      data: committee,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};