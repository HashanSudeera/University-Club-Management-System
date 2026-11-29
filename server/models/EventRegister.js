import mongoose from "mongoose";

const EventRegisterSchema = new mongoose.Schema(
  {
    eventReg_id: {
      type: String,
      unique: true,
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    event_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    addons: {
      type: mongoose.Schema.Types.Mixed,
    },
    ticket_path: {
      type: String,
    },
    // 🛡️ Attendance & Anti-Duplicate Check
    checkedIn: {
      type: Boolean,
      default: false,
    },
    checkedInAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Prevents duplicate registrations
EventRegisterSchema.index({ user_id: 1, event_id: 1 }, { unique: true });

export default mongoose.model("EventRegister", EventRegisterSchema);