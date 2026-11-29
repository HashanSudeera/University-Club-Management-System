import mongoose from "mongoose";
import EventRegister from "../models/EventRegister.js";
import Event from "../models/Event.js";
import Club from "../models/ClubPage.js";
import { awardXP } from "../utils/gamification.js";

export const findEventByIdentifier = async (identifier) => {
  if (!identifier) return null;
  const query = mongoose.Types.ObjectId.isValid(identifier)
    ? { _id: identifier }
    : { event_id: identifier };
  return Event.findOne(query);
};

export const performEventRegistration = async (eventIdentifier, userId, addons = {}) => {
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

  const customRegId = `REG-${existingEvent._id}-${Date.now()}`;

  const newRegistration = await EventRegister.create({
    eventReg_id: customRegId,
    user_id: userId,
    event_id: existingEvent._id,
    addons: addons || {},
  });

  await Event.findByIdAndUpdate(
    existingEvent._id,
    { $addToSet: { participants: userId } },
    { new: true }
  );

  const club = existingEvent.club_id
    ? await Club.findOne({ club_id: existingEvent.club_id }).select("_id")
    : null;

  const reward = await awardXP(userId, club?._id, "EARLY_RSVP", existingEvent._id);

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
