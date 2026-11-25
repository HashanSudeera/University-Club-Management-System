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

    if (existingRegistration) {
      return res.status(400).json({
        success: false,
        message: "You have already registered for this event",
      });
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

    return res.status(201).json({
      success: true,
      message: "Successfully registered for the event",
      data: newRegistration,
    });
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