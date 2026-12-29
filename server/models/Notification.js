import mongoose from "mongoose";

const NotificationSchema = new mongoose.Schema(
  {
    notifi_id: {
      type: String,
      unique: true,
      required: true,
    },
    recipient: {
      type: String,
      enum: ["personal", "club"],
      default: "personal",
      required: true,
    },
    recipient_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Club",
    },
    type: {
      type: String,
      enum: [
        "ADMIN_REQUEST",
        "CLUB_APPROVED",
        "CLUB_REJECTED",
        "CLUB_VISIBILITY",
        "CLUB_DELETED",
        "CLUB_JOIN",
        "ANNOUNCEMENT",
        "CLUB_EVENT",
        "CLUB_POST",
        "PROMOTION",
        "GENERAL",
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    link: {
      type: String,
      default: "",
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

NotificationSchema.index({ recipient_id: 1, createdAt: -1 });

export default mongoose.model("Notification", NotificationSchema);
