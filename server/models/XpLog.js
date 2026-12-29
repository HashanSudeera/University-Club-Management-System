import mongoose from "mongoose";

const XpLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  clubId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Club",
    required: true,
  },
  action: {
    type: String,
    enum: ["JOIN_CLUB", "EARLY_RSVP", "EVENT_ATTENDED", "EVENT_FEEDBACK", "VOLUNTEER"],
    required: true,
  },
  points: {
    type: Number,
    required: true,
  },
  referenceId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Prevent duplicate XP farming per user, club, action, and reference
XpLogSchema.index({ userId: 1, clubId: 1, action: 1, referenceId: 1 }, { unique: true });

export default mongoose.model("XpLog", XpLogSchema);
