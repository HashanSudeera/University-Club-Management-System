import mongoose from "mongoose";

const AnnouncementSchema = new mongoose.Schema(
  {
    announcement_id: {
      type: String,
      unique: true
    },

    // Identifies whether this is a club or global announcement
    announcement_type: {
      type: String,
      enum: ["club", "global"],
      default: "club"
    },

    // Required only for club announcements
    club_id: {
      type: String,
      required: function () {
        return this.announcement_type === "club";
      }
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    category: {
      type: String,
      default: "General"
    },

    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft"
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    publishedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model("Announcement", AnnouncementSchema);