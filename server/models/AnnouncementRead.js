
import mongoose from "mongoose";

const AnnouncementReadSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    announcement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Announcement",
      required: true
    },

    readAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Each member can have only one read record per announcement
AnnouncementReadSchema.index(
  { user_id: 1, announcement: 1 },
  { unique: true }
);

export default mongoose.model(
  "AnnouncementRead",
  AnnouncementReadSchema
);
